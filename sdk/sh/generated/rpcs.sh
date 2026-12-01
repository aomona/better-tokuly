#!/bin/sh
# GENERATED FILE — do not edit by hand.
# Source: sdk/catalog/rpcs.json (descriptorSha256=42e2621cf38ffe1ee17df22abe130112efcfddefbd931aa94551f751dbf63f5d)
# Generator: sdk/sh/tools/generate.sh (python3 stdlib only).
# Regenerate: sh tools/generate.sh  (from sdk/sh)
# Covers 123 services / 1156 RPCs.

TOKULY_RPC_CATALOG_VERSION=2
TOKULY_DESCRIPTOR_SHA256="42e2621cf38ffe1ee17df22abe130112efcfddefbd931aa94551f751dbf63f5d"
TOKULY_SERVICE_COUNT=123
TOKULY_METHOD_COUNT=1156

tokuly__service_list() {
  cat <<'TOKULY_SERVICES_EOF'
tokuly.admin.v1.AnnouncementService
tokuly.admin.v1.FeatureFlagService
tokuly.admin.v1.ModerationService
tokuly.admin.v1.ServerSettingsService
tokuly.admin.v1.SystemService
tokuly.admin.v1.UserAdminService
tokuly.ask.v1.AskModerationService
tokuly.ask.v1.ComplimentService
tokuly.ask.v1.PromptService
tokuly.ask.v1.QuestionBoxService
tokuly.chat.v1.AssistAdminService
tokuly.chat.v1.AssistService
tokuly.chat.v1.CallService
tokuly.chat.v1.ConversationService
tokuly.chat.v1.MessageService
tokuly.chat.v1.PovService
tokuly.community.v1.CommunityBoardService
tokuly.community.v1.CommunityDiscoveryService
tokuly.community.v1.CommunityEventService
tokuly.community.v1.CommunityModerationService
tokuly.community.v1.CommunityService
tokuly.dev.v1.AppService
tokuly.dev.v1.AuthorizationService
tokuly.dev.v1.BotService
tokuly.dev.v1.MiniAppReviewService
tokuly.dev.v1.MiniAppService
tokuly.dev.v1.ReferenceService
tokuly.dev.v1.TokenService
tokuly.dev.v1.UsageService
tokuly.dev.v1.WebhookService
tokuly.emoji.v1.EmojiAdminService
tokuly.emoji.v1.EmojiService
tokuly.emoji.v1.EmojiSubmissionService
tokuly.engagement.v1.BookmarkService
tokuly.engagement.v1.CommentModerationService
tokuly.engagement.v1.CommentService
tokuly.engagement.v1.EngagementService
tokuly.engagement.v1.ReactionService
tokuly.engagement.v1.ReportService
tokuly.federation.v1.FederationAdminService
tokuly.federation.v1.FederationService
tokuly.feed.v1.ActivityService
tokuly.feed.v1.HomeFeedService
tokuly.feed.v1.MapStoryService
tokuly.feed.v1.NewsAdminService
tokuly.feed.v1.NewsService
tokuly.feed.v1.RecapService
tokuly.geo.v1.FootprintService
tokuly.geo.v1.HistoryService
tokuly.geo.v1.ImportService
tokuly.geo.v1.LocationService
tokuly.geo.v1.PlaceService
tokuly.geo.v1.SafetyService
tokuly.geo.v1.TripService
tokuly.identity.v1.AccountService
tokuly.identity.v1.AuthService
tokuly.identity.v1.ProfileService
tokuly.live.v1.ClipService
tokuly.live.v1.LiveAnalyticsService
tokuly.live.v1.LiveChatService
tokuly.live.v1.LiveGiftService
tokuly.live.v1.LivePollService
tokuly.live.v1.LiveStreamService
tokuly.live.v1.OverlayService
tokuly.media.v1.MediaService
tokuly.moments.v1.MomentAdminService
tokuly.moments.v1.MomentReactionService
tokuly.moments.v1.MomentService
tokuly.notes.v1.AntennaService
tokuly.notes.v1.ClipService
tokuly.notes.v1.NoteChannelService
tokuly.notes.v1.NoteDraftService
tokuly.notes.v1.NoteListService
tokuly.notes.v1.NoteMuteService
tokuly.notes.v1.NoteService
tokuly.notes.v1.StoryService
tokuly.notify.v1.InboxService
tokuly.notify.v1.PreferencesService
tokuly.notify.v1.PushService
tokuly.plans.v1.AnniversaryService
tokuly.plans.v1.CalendarService
tokuly.plans.v1.FreeService
tokuly.plans.v1.PlanService
tokuly.plans.v1.PollService
tokuly.quest.v1.BadgeService
tokuly.quest.v1.LeaderboardService
tokuly.quest.v1.MissionService
tokuly.quest.v1.QuestAdminService
tokuly.quest.v1.QuestService
tokuly.quest.v1.StreakService
tokuly.realtime.v1.RealtimeService
tokuly.school.v1.AssignmentService
tokuly.school.v1.ExamService
tokuly.school.v1.SchoolService
tokuly.school.v1.StudyRoomService
tokuly.school.v1.StudyService
tokuly.school.v1.TimetableService
tokuly.search.v1.SearchAdminService
tokuly.search.v1.SearchService
tokuly.shorts.v1.ShortAnalyticsService
tokuly.shorts.v1.ShortDiscoveryService
tokuly.shorts.v1.ShortFeedService
tokuly.shorts.v1.ShortService
tokuly.social.v1.CircleService
tokuly.social.v1.FollowService
tokuly.social.v1.FriendService
tokuly.social.v1.InteractionService
tokuly.spaces.v1.HangoutService
tokuly.spaces.v1.SpaceService
tokuly.stamp.v1.StampLibraryService
tokuly.stamp.v1.StampReviewService
tokuly.stamp.v1.StampStoreService
tokuly.stamp.v1.StampStudioService
tokuly.video.v1.ChannelService
tokuly.video.v1.PlaybackService
tokuly.video.v1.PlaylistService
tokuly.video.v1.StudioAnalyticsService
tokuly.video.v1.VideoFeedService
tokuly.video.v1.VideoService
tokuly.video.v1.WatchPartyService
tokuly.wallet.v1.EarningsService
tokuly.wallet.v1.WalletAdminService
tokuly.wallet.v1.WalletService
TOKULY_SERVICES_EOF
}

tokuly__has_service() {
  case "$1" in
    tokuly.admin.v1.AnnouncementService) return 0 ;;
    tokuly.admin.v1.FeatureFlagService) return 0 ;;
    tokuly.admin.v1.ModerationService) return 0 ;;
    tokuly.admin.v1.ServerSettingsService) return 0 ;;
    tokuly.admin.v1.SystemService) return 0 ;;
    tokuly.admin.v1.UserAdminService) return 0 ;;
    tokuly.ask.v1.AskModerationService) return 0 ;;
    tokuly.ask.v1.ComplimentService) return 0 ;;
    tokuly.ask.v1.PromptService) return 0 ;;
    tokuly.ask.v1.QuestionBoxService) return 0 ;;
    tokuly.chat.v1.AssistAdminService) return 0 ;;
    tokuly.chat.v1.AssistService) return 0 ;;
    tokuly.chat.v1.CallService) return 0 ;;
    tokuly.chat.v1.ConversationService) return 0 ;;
    tokuly.chat.v1.MessageService) return 0 ;;
    tokuly.chat.v1.PovService) return 0 ;;
    tokuly.community.v1.CommunityBoardService) return 0 ;;
    tokuly.community.v1.CommunityDiscoveryService) return 0 ;;
    tokuly.community.v1.CommunityEventService) return 0 ;;
    tokuly.community.v1.CommunityModerationService) return 0 ;;
    tokuly.community.v1.CommunityService) return 0 ;;
    tokuly.dev.v1.AppService) return 0 ;;
    tokuly.dev.v1.AuthorizationService) return 0 ;;
    tokuly.dev.v1.BotService) return 0 ;;
    tokuly.dev.v1.MiniAppReviewService) return 0 ;;
    tokuly.dev.v1.MiniAppService) return 0 ;;
    tokuly.dev.v1.ReferenceService) return 0 ;;
    tokuly.dev.v1.TokenService) return 0 ;;
    tokuly.dev.v1.UsageService) return 0 ;;
    tokuly.dev.v1.WebhookService) return 0 ;;
    tokuly.emoji.v1.EmojiAdminService) return 0 ;;
    tokuly.emoji.v1.EmojiService) return 0 ;;
    tokuly.emoji.v1.EmojiSubmissionService) return 0 ;;
    tokuly.engagement.v1.BookmarkService) return 0 ;;
    tokuly.engagement.v1.CommentModerationService) return 0 ;;
    tokuly.engagement.v1.CommentService) return 0 ;;
    tokuly.engagement.v1.EngagementService) return 0 ;;
    tokuly.engagement.v1.ReactionService) return 0 ;;
    tokuly.engagement.v1.ReportService) return 0 ;;
    tokuly.federation.v1.FederationAdminService) return 0 ;;
    tokuly.federation.v1.FederationService) return 0 ;;
    tokuly.feed.v1.ActivityService) return 0 ;;
    tokuly.feed.v1.HomeFeedService) return 0 ;;
    tokuly.feed.v1.MapStoryService) return 0 ;;
    tokuly.feed.v1.NewsAdminService) return 0 ;;
    tokuly.feed.v1.NewsService) return 0 ;;
    tokuly.feed.v1.RecapService) return 0 ;;
    tokuly.geo.v1.FootprintService) return 0 ;;
    tokuly.geo.v1.HistoryService) return 0 ;;
    tokuly.geo.v1.ImportService) return 0 ;;
    tokuly.geo.v1.LocationService) return 0 ;;
    tokuly.geo.v1.PlaceService) return 0 ;;
    tokuly.geo.v1.SafetyService) return 0 ;;
    tokuly.geo.v1.TripService) return 0 ;;
    tokuly.identity.v1.AccountService) return 0 ;;
    tokuly.identity.v1.AuthService) return 0 ;;
    tokuly.identity.v1.ProfileService) return 0 ;;
    tokuly.live.v1.ClipService) return 0 ;;
    tokuly.live.v1.LiveAnalyticsService) return 0 ;;
    tokuly.live.v1.LiveChatService) return 0 ;;
    tokuly.live.v1.LiveGiftService) return 0 ;;
    tokuly.live.v1.LivePollService) return 0 ;;
    tokuly.live.v1.LiveStreamService) return 0 ;;
    tokuly.live.v1.OverlayService) return 0 ;;
    tokuly.media.v1.MediaService) return 0 ;;
    tokuly.moments.v1.MomentAdminService) return 0 ;;
    tokuly.moments.v1.MomentReactionService) return 0 ;;
    tokuly.moments.v1.MomentService) return 0 ;;
    tokuly.notes.v1.AntennaService) return 0 ;;
    tokuly.notes.v1.ClipService) return 0 ;;
    tokuly.notes.v1.NoteChannelService) return 0 ;;
    tokuly.notes.v1.NoteDraftService) return 0 ;;
    tokuly.notes.v1.NoteListService) return 0 ;;
    tokuly.notes.v1.NoteMuteService) return 0 ;;
    tokuly.notes.v1.NoteService) return 0 ;;
    tokuly.notes.v1.StoryService) return 0 ;;
    tokuly.notify.v1.InboxService) return 0 ;;
    tokuly.notify.v1.PreferencesService) return 0 ;;
    tokuly.notify.v1.PushService) return 0 ;;
    tokuly.plans.v1.AnniversaryService) return 0 ;;
    tokuly.plans.v1.CalendarService) return 0 ;;
    tokuly.plans.v1.FreeService) return 0 ;;
    tokuly.plans.v1.PlanService) return 0 ;;
    tokuly.plans.v1.PollService) return 0 ;;
    tokuly.quest.v1.BadgeService) return 0 ;;
    tokuly.quest.v1.LeaderboardService) return 0 ;;
    tokuly.quest.v1.MissionService) return 0 ;;
    tokuly.quest.v1.QuestAdminService) return 0 ;;
    tokuly.quest.v1.QuestService) return 0 ;;
    tokuly.quest.v1.StreakService) return 0 ;;
    tokuly.realtime.v1.RealtimeService) return 0 ;;
    tokuly.school.v1.AssignmentService) return 0 ;;
    tokuly.school.v1.ExamService) return 0 ;;
    tokuly.school.v1.SchoolService) return 0 ;;
    tokuly.school.v1.StudyRoomService) return 0 ;;
    tokuly.school.v1.StudyService) return 0 ;;
    tokuly.school.v1.TimetableService) return 0 ;;
    tokuly.search.v1.SearchAdminService) return 0 ;;
    tokuly.search.v1.SearchService) return 0 ;;
    tokuly.shorts.v1.ShortAnalyticsService) return 0 ;;
    tokuly.shorts.v1.ShortDiscoveryService) return 0 ;;
    tokuly.shorts.v1.ShortFeedService) return 0 ;;
    tokuly.shorts.v1.ShortService) return 0 ;;
    tokuly.social.v1.CircleService) return 0 ;;
    tokuly.social.v1.FollowService) return 0 ;;
    tokuly.social.v1.FriendService) return 0 ;;
    tokuly.social.v1.InteractionService) return 0 ;;
    tokuly.spaces.v1.HangoutService) return 0 ;;
    tokuly.spaces.v1.SpaceService) return 0 ;;
    tokuly.stamp.v1.StampLibraryService) return 0 ;;
    tokuly.stamp.v1.StampReviewService) return 0 ;;
    tokuly.stamp.v1.StampStoreService) return 0 ;;
    tokuly.stamp.v1.StampStudioService) return 0 ;;
    tokuly.video.v1.ChannelService) return 0 ;;
    tokuly.video.v1.PlaybackService) return 0 ;;
    tokuly.video.v1.PlaylistService) return 0 ;;
    tokuly.video.v1.StudioAnalyticsService) return 0 ;;
    tokuly.video.v1.VideoFeedService) return 0 ;;
    tokuly.video.v1.VideoService) return 0 ;;
    tokuly.video.v1.WatchPartyService) return 0 ;;
    tokuly.wallet.v1.EarningsService) return 0 ;;
    tokuly.wallet.v1.WalletAdminService) return 0 ;;
    tokuly.wallet.v1.WalletService) return 0 ;;
    *) return 1 ;;
  esac
}

tokuly__method_list() {
  case "$1" in
    tokuly.admin.v1.AnnouncementService)
      printf '%s\n' "ListAnnouncements"
      printf '%s\n' "GetAnnouncement"
      printf '%s\n' "ListManagedAnnouncements"
      printf '%s\n' "GetManagedAnnouncement"
      printf '%s\n' "CreateAnnouncement"
      printf '%s\n' "UpdateAnnouncement"
      printf '%s\n' "PublishAnnouncement"
      printf '%s\n' "UnpublishAnnouncement"
      printf '%s\n' "DeleteAnnouncement"
      ;;
    tokuly.admin.v1.FeatureFlagService)
      printf '%s\n' "ListFlags"
      printf '%s\n' "CreateFlag"
      printf '%s\n' "UpdateFlag"
      printf '%s\n' "DeleteFlag"
      printf '%s\n' "EvaluateFlags"
      ;;
    tokuly.admin.v1.ModerationService)
      printf '%s\n' "ListCases"
      printf '%s\n' "GetCase"
      printf '%s\n' "GetReportedProfile"
      printf '%s\n' "ListCaseReports"
      printf '%s\n' "AssignCase"
      printf '%s\n' "AddCaseNote"
      printf '%s\n' "ResolveCase"
      printf '%s\n' "ReopenCase"
      printf '%s\n' "TakedownContent"
      printf '%s\n' "ListModerationActions"
      ;;
    tokuly.admin.v1.ServerSettingsService)
      printf '%s\n' "ListServerSettings"
      printf '%s\n' "UpdateServerSetting"
      printf '%s\n' "ExportServerSettings"
      printf '%s\n' "ListServerSettingChanges"
      ;;
    tokuly.admin.v1.SystemService)
      printf '%s\n' "GetServerStats"
      printf '%s\n' "ListAuditLog"
      printf '%s\n' "ListDeadLetters"
      printf '%s\n' "RedriveDeadLetters"
      ;;
    tokuly.admin.v1.UserAdminService)
      printf '%s\n' "SearchUsers"
      printf '%s\n' "GetUser"
      printf '%s\n' "WarnUser"
      printf '%s\n' "SuspendUser"
      printf '%s\n' "UnsuspendUser"
      printf '%s\n' "SetUserVerified"
      printf '%s\n' "SetUserRoles"
      printf '%s\n' "RevokeUserSessions"
      ;;
    tokuly.ask.v1.AskModerationService)
      printf '%s\n' "InspectQuestion"
      printf '%s\n' "InspectPromptResponse"
      printf '%s\n' "InspectFlame"
      printf '%s\n' "ListPollQuestions"
      printf '%s\n' "AddPollQuestion"
      printf '%s\n' "SetPollQuestionEnabled"
      ;;
    tokuly.ask.v1.ComplimentService)
      printf '%s\n' "GetRound"
      printf '%s\n' "Vote"
      printf '%s\n' "SkipPoll"
      printf '%s\n' "ShufflePoll"
      printf '%s\n' "ListFlames"
      printf '%s\n' "GetFlameSummary"
      printf '%s\n' "MarkFlamesSeen"
      printf '%s\n' "BuyHint"
      printf '%s\n' "GetTopFlames"
      ;;
    tokuly.ask.v1.PromptService)
      printf '%s\n' "CreatePrompt"
      printf '%s\n' "ClosePrompt"
      printf '%s\n' "DeletePrompt"
      printf '%s\n' "GetPrompt"
      printf '%s\n' "ListPrompts"
      printf '%s\n' "ListFriendPrompts"
      printf '%s\n' "RespondToPrompt"
      printf '%s\n' "ListPromptResponses"
      printf '%s\n' "ListPublishedResponses"
      printf '%s\n' "SetResponsePublished"
      printf '%s\n' "ReleaseResponse"
      printf '%s\n' "DeleteResponse"
      ;;
    tokuly.ask.v1.QuestionBoxService)
      printf '%s\n' "GetSettings"
      printf '%s\n' "UpdateSettings"
      printf '%s\n' "GetBox"
      printf '%s\n' "AskQuestion"
      printf '%s\n' "ListAskedQuestions"
      printf '%s\n' "WithdrawQuestion"
      printf '%s\n' "ListInbox"
      printf '%s\n' "GetInboxCounts"
      printf '%s\n' "MarkQuestionsRead"
      printf '%s\n' "MoveQuestion"
      printf '%s\n' "DeleteQuestion"
      printf '%s\n' "AnswerQuestion"
      printf '%s\n' "UpdateAnswer"
      printf '%s\n' "DeleteAnswer"
      printf '%s\n' "ListAnswers"
      printf '%s\n' "GetQuestion"
      printf '%s\n' "BlockSender"
      printf '%s\n' "ListSenderBlocks"
      printf '%s\n' "UnblockSender"
      ;;
    tokuly.chat.v1.AssistAdminService)
      printf '%s\n' "GetAssistInstance"
      printf '%s\n' "UpdateAssistProvider"
      printf '%s\n' "SetDefaultAssistProvider"
      ;;
    tokuly.chat.v1.AssistService)
      printf '%s\n' "RewriteDraft"
      printf '%s\n' "SuggestReplies"
      printf '%s\n' "TranslateMessage"
      printf '%s\n' "GetAssistSettings"
      printf '%s\n' "ChooseAssistProvider"
      printf '%s\n' "SetOwnApiKey"
      printf '%s\n' "RemoveOwnApiKey"
      printf '%s\n' "SetAiMessageConsent"
      printf '%s\n' "OpenBotConversation"
      printf '%s\n' "SetBotEnabled"
      printf '%s\n' "SetBotToolAllowed"
      ;;
    tokuly.chat.v1.CallService)
      printf '%s\n' "StartCall"
      printf '%s\n' "JoinCall"
      printf '%s\n' "DeclineCall"
      printf '%s\n' "LeaveCall"
      printf '%s\n' "GetCall"
      printf '%s\n' "ListCalls"
      ;;
    tokuly.chat.v1.ConversationService)
      printf '%s\n' "GetCapabilities"
      printf '%s\n' "OpenDirect"
      printf '%s\n' "CreateGroup"
      printf '%s\n' "GetConversation"
      printf '%s\n' "ListConversations"
      printf '%s\n' "UpdateGroup"
      printf '%s\n' "ListMembers"
      printf '%s\n' "AddMembers"
      printf '%s\n' "RemoveMember"
      printf '%s\n' "SetMemberRole"
      printf '%s\n' "LeaveConversation"
      printf '%s\n' "UpdatePreferences"
      printf '%s\n' "HideConversation"
      printf '%s\n' "RespondToRequest"
      printf '%s\n' "MarkRead"
      printf '%s\n' "GetUnreadCounts"
      ;;
    tokuly.chat.v1.MessageService)
      printf '%s\n' "SendMessage"
      printf '%s\n' "SendHello"
      printf '%s\n' "EditMessage"
      printf '%s\n' "DeleteMessage"
      printf '%s\n' "GetMessage"
      printf '%s\n' "ListMessages"
      printf '%s\n' "SearchMessages"
      printf '%s\n' "ForwardMessages"
      printf '%s\n' "AddReaction"
      printf '%s\n' "RemoveReaction"
      printf '%s\n' "ListReactions"
      printf '%s\n' "PinMessage"
      printf '%s\n' "UnpinMessage"
      printf '%s\n' "ListPinnedMessages"
      printf '%s\n' "ListReadReceipts"
      printf '%s\n' "ListSharedMedia"
      ;;
    tokuly.chat.v1.PovService)
      printf '%s\n' "RequestPov"
      printf '%s\n' "AnswerPov"
      printf '%s\n' "DeclinePov"
      printf '%s\n' "CancelPov"
      printf '%s\n' "SavePov"
      ;;
    tokuly.community.v1.CommunityBoardService)
      printf '%s\n' "CreateChannel"
      printf '%s\n' "UpdateChannel"
      printf '%s\n' "DeleteChannel"
      printf '%s\n' "ReorderChannels"
      printf '%s\n' "ListChannels"
      printf '%s\n' "CreateThread"
      printf '%s\n' "GetThread"
      printf '%s\n' "UpdateThread"
      printf '%s\n' "DeleteThread"
      printf '%s\n' "ListThreads"
      printf '%s\n' "ListAnnouncements"
      printf '%s\n' "ListFollowedThreads"
      printf '%s\n' "PinThread"
      printf '%s\n' "LockThread"
      printf '%s\n' "SetAnnouncement"
      printf '%s\n' "SetThreadFollow"
      printf '%s\n' "MarkRead"
      printf '%s\n' "VotePoll"
      printf '%s\n' "ClosePoll"
      printf '%s\n' "CreateReply"
      printf '%s\n' "GetReply"
      printf '%s\n' "UpdateReply"
      printf '%s\n' "DeleteReply"
      printf '%s\n' "ListReplies"
      ;;
    tokuly.community.v1.CommunityDiscoveryService)
      printf '%s\n' "ListDirectory"
      printf '%s\n' "ListTrending"
      printf '%s\n' "ListFriendsCommunities"
      printf '%s\n' "ListSchoolCommunities"
      printf '%s\n' "ListPopularTags"
      ;;
    tokuly.community.v1.CommunityEventService)
      printf '%s\n' "CreateEvent"
      printf '%s\n' "UpdateEvent"
      printf '%s\n' "CancelEvent"
      printf '%s\n' "DeleteEvent"
      printf '%s\n' "GetEvent"
      printf '%s\n' "ListEvents"
      printf '%s\n' "ListMyEvents"
      printf '%s\n' "Rsvp"
      printf '%s\n' "ListAttendees"
      printf '%s\n' "GetCheckInCode"
      printf '%s\n' "CheckIn"
      printf '%s\n' "CheckInAttendee"
      ;;
    tokuly.community.v1.CommunityModerationService)
      printf '%s\n' "RemoveMember"
      printf '%s\n' "BanMember"
      printf '%s\n' "UnbanMember"
      printf '%s\n' "ListBans"
      printf '%s\n' "TimeoutMember"
      printf '%s\n' "ClearTimeout"
      printf '%s\n' "GetSafetySettings"
      printf '%s\n' "UpdateSafetySettings"
      printf '%s\n' "SetSlowMode"
      printf '%s\n' "ListReviewQueue"
      printf '%s\n' "ReviewPost"
      printf '%s\n' "RevealAuthor"
      printf '%s\n' "GetContentHistory"
      printf '%s\n' "ListModerationLog"
      ;;
    tokuly.community.v1.CommunityService)
      printf '%s\n' "CreateCommunity"
      printf '%s\n' "GetCommunity"
      printf '%s\n' "UpdateCommunity"
      printf '%s\n' "DeleteCommunity"
      printf '%s\n' "CheckHandle"
      printf '%s\n' "TransferOwnership"
      printf '%s\n' "ListMyCommunities"
      printf '%s\n' "ListUserCommunities"
      printf '%s\n' "JoinCommunity"
      printf '%s\n' "PreviewInvite"
      printf '%s\n' "LeaveCommunity"
      printf '%s\n' "CancelJoinRequest"
      printf '%s\n' "ListJoinRequests"
      printf '%s\n' "RespondJoinRequest"
      printf '%s\n' "ListMembers"
      printf '%s\n' "GetMember"
      printf '%s\n' "SetMemberRole"
      printf '%s\n' "UpdateMembership"
      printf '%s\n' "CreateInvite"
      printf '%s\n' "ListInvites"
      printf '%s\n' "RevokeInvite"
      ;;
    tokuly.dev.v1.AppService)
      printf '%s\n' "CreateApp"
      printf '%s\n' "UpdateApp"
      printf '%s\n' "GetApp"
      printf '%s\n' "ListApps"
      printf '%s\n' "DeleteApp"
      printf '%s\n' "RotateClientSecret"
      printf '%s\n' "ListAppUsers"
      ;;
    tokuly.dev.v1.AuthorizationService)
      printf '%s\n' "GetPublicApp"
      printf '%s\n' "GetConsent"
      printf '%s\n' "ApproveAuthorization"
      printf '%s\n' "DenyAuthorization"
      printf '%s\n' "GetDeviceConsent"
      printf '%s\n' "ApproveDevice"
      printf '%s\n' "DenyDevice"
      printf '%s\n' "ListAuthorizedApps"
      printf '%s\n' "RevokeAuthorizedApp"
      ;;
    tokuly.dev.v1.BotService)
      printf '%s\n' "CreateBot"
      printf '%s\n' "GetBot"
      printf '%s\n' "ListBots"
      printf '%s\n' "UpdateBot"
      printf '%s\n' "SetBotDisabled"
      printf '%s\n' "DeleteBot"
      printf '%s\n' "CreateBotToken"
      printf '%s\n' "ListBotTokens"
      printf '%s\n' "RevokeBotToken"
      printf '%s\n' "OfferBotTransfer"
      printf '%s\n' "ListBotTransfers"
      printf '%s\n' "AcceptBotTransfer"
      printf '%s\n' "CancelBotTransfer"
      ;;
    tokuly.dev.v1.MiniAppReviewService)
      printf '%s\n' "ListMiniAppReviews"
      printf '%s\n' "ReviewMiniApp"
      ;;
    tokuly.dev.v1.MiniAppService)
      printf '%s\n' "ListMiniAppScopes"
      printf '%s\n' "GetMiniAppReview"
      printf '%s\n' "SetMiniAppManifest"
      printf '%s\n' "SubmitMiniApp"
      printf '%s\n' "DeleteMiniApp"
      printf '%s\n' "GetMiniApp"
      printf '%s\n' "ListMiniApps"
      printf '%s\n' "GrantMiniApp"
      printf '%s\n' "RevokeMiniAppGrant"
      printf '%s\n' "GetMiniAppPeople"
      printf '%s\n' "CheckMiniAppFriends"
      printf '%s\n' "StartMiniAppSignIn"
      ;;
    tokuly.dev.v1.ReferenceService)
      printf '%s\n' "ListServices"
      printf '%s\n' "GetMethod"
      ;;
    tokuly.dev.v1.TokenService)
      printf '%s\n' "ListScopes"
      printf '%s\n' "CreateToken"
      printf '%s\n' "ListTokens"
      printf '%s\n' "RevokeToken"
      printf '%s\n' "GetCurrentToken"
      ;;
    tokuly.dev.v1.UsageService)
      printf '%s\n' "GetUsage"
      ;;
    tokuly.dev.v1.WebhookService)
      printf '%s\n' "ListEventTypes"
      printf '%s\n' "CreateWebhook"
      printf '%s\n' "UpdateWebhook"
      printf '%s\n' "GetWebhook"
      printf '%s\n' "ListWebhooks"
      printf '%s\n' "DeleteWebhook"
      printf '%s\n' "RotateWebhookSecret"
      printf '%s\n' "PingWebhook"
      printf '%s\n' "ListDeliveries"
      printf '%s\n' "GetDelivery"
      printf '%s\n' "ReplayDelivery"
      ;;
    tokuly.emoji.v1.EmojiAdminService)
      printf '%s\n' "ListReviewQueue"
      printf '%s\n' "ApproveEmoji"
      printf '%s\n' "RejectEmoji"
      printf '%s\n' "ListEmoji"
      printf '%s\n' "AddEmoji"
      printf '%s\n' "UpdateEmoji"
      printf '%s\n' "DisableEmoji"
      printf '%s\n' "EnableEmoji"
      printf '%s\n' "DeleteEmoji"
      printf '%s\n' "BulkUpdateEmoji"
      printf '%s\n' "BulkDeleteEmoji"
      printf '%s\n' "SetSubmitterTrusted"
      printf '%s\n' "ListTrustedSubmitters"
      printf '%s\n' "CreateCategory"
      printf '%s\n' "RenameCategory"
      printf '%s\n' "ReorderCategories"
      printf '%s\n' "DeleteCategory"
      printf '%s\n' "StartImport"
      printf '%s\n' "GetImport"
      printf '%s\n' "ListImports"
      printf '%s\n' "StartExport"
      printf '%s\n' "GetExport"
      printf '%s\n' "ListExports"
      ;;
    tokuly.emoji.v1.EmojiService)
      printf '%s\n' "GetCatalog"
      printf '%s\n' "GetCatalogChanges"
      printf '%s\n' "SearchEmoji"
      printf '%s\n' "ListPopularEmoji"
      printf '%s\n' "ListNewestEmoji"
      printf '%s\n' "GetEmoji"
      printf '%s\n' "ListCategories"
      printf '%s\n' "ListAuthorEmoji"
      printf '%s\n' "GetDeck"
      printf '%s\n' "SetDeck"
      printf '%s\n' "ResetDeck"
      printf '%s\n' "RecordUse"
      printf '%s\n' "ListRecentEmoji"
      printf '%s\n' "ClearRecentEmoji"
      ;;
    tokuly.emoji.v1.EmojiSubmissionService)
      printf '%s\n' "GetSubmitterProfile"
      printf '%s\n' "CheckName"
      printf '%s\n' "SubmitEmoji"
      printf '%s\n' "UpdateSubmission"
      printf '%s\n' "WithdrawSubmission"
      printf '%s\n' "ListMySubmissions"
      ;;
    tokuly.engagement.v1.BookmarkService)
      printf '%s\n' "AddBookmark"
      printf '%s\n' "RemoveBookmark"
      printf '%s\n' "ListBookmarks"
      printf '%s\n' "ListCollections"
      printf '%s\n' "CreateCollection"
      printf '%s\n' "UpdateCollection"
      printf '%s\n' "DeleteCollection"
      ;;
    tokuly.engagement.v1.CommentModerationService)
      printf '%s\n' "ListReceivedComments"
      printf '%s\n' "ApproveComment"
      printf '%s\n' "HideComment"
      printf '%s\n' "GetModerationSettings"
      printf '%s\n' "UpdateModerationSettings"
      printf '%s\n' "BlockCommenter"
      printf '%s\n' "UnblockCommenter"
      printf '%s\n' "ListBlockedCommenters"
      ;;
    tokuly.engagement.v1.CommentService)
      printf '%s\n' "ListComments"
      printf '%s\n' "ListReplies"
      printf '%s\n' "GetComment"
      printf '%s\n' "CreateComment"
      printf '%s\n' "UpdateComment"
      printf '%s\n' "DeleteComment"
      printf '%s\n' "PinComment"
      printf '%s\n' "UnpinComment"
      printf '%s\n' "SetCommentHeart"
      printf '%s\n' "ListMyComments"
      ;;
    tokuly.engagement.v1.EngagementService)
      printf '%s\n' "GetEngagement"
      printf '%s\n' "BatchGetEngagement"
      printf '%s\n' "RecordShare"
      printf '%s\n' "GetShareStats"
      ;;
    tokuly.engagement.v1.ReactionService)
      printf '%s\n' "SetReaction"
      printf '%s\n' "RemoveReaction"
      printf '%s\n' "ListReactions"
      printf '%s\n' "ListMyReactions"
      printf '%s\n' "GetReactionSettings"
      printf '%s\n' "UpdateReactionSettings"
      ;;
    tokuly.engagement.v1.ReportService)
      printf '%s\n' "CreateReport"
      printf '%s\n' "ListMyReports"
      ;;
    tokuly.federation.v1.FederationAdminService)
      printf '%s\n' "ListInstances"
      printf '%s\n' "SetInstancePolicy"
      printf '%s\n' "ListInstanceActions"
      ;;
    tokuly.federation.v1.FederationService)
      printf '%s\n' "GetFederationSettings"
      printf '%s\n' "UpdateFederationSettings"
      printf '%s\n' "RotateFederationKey"
      printf '%s\n' "ListRemoteFollowers"
      printf '%s\n' "RemoveRemoteFollower"
      printf '%s\n' "LookUpRemoteAccount"
      printf '%s\n' "FollowRemoteAccount"
      printf '%s\n' "UnfollowRemoteAccount"
      printf '%s\n' "ListRemoteFollowing"
      printf '%s\n' "BlockRemoteAccount"
      printf '%s\n' "UnblockRemoteAccount"
      printf '%s\n' "HideRemoteServer"
      printf '%s\n' "UnhideRemoteServer"
      printf '%s\n' "ListHiddenRemoteServers"
      ;;
    tokuly.feed.v1.ActivityService)
      printf '%s\n' "ListMyActivity"
      printf '%s\n' "DeleteActivity"
      printf '%s\n' "ClearActivity"
      printf '%s\n' "ListUserActivity"
      printf '%s\n' "ListFriendsActivity"
      printf '%s\n' "GetActivityPreferences"
      printf '%s\n' "SetActivityKindVisibility"
      ;;
    tokuly.feed.v1.HomeFeedService)
      printf '%s\n' "ListHomeFeed"
      ;;
    tokuly.feed.v1.MapStoryService)
      printf '%s\n' "ListMapStories"
      printf '%s\n' "GetMapStoryTray"
      printf '%s\n' "MarkMapStorySeen"
      ;;
    tokuly.feed.v1.NewsAdminService)
      printf '%s\n' "ListManagedNewsSources"
      printf '%s\n' "CreateNewsSource"
      printf '%s\n' "UpdateNewsSource"
      printf '%s\n' "DeleteNewsSource"
      printf '%s\n' "RefreshNewsSources"
      printf '%s\n' "RemoveNewsArticle"
      ;;
    tokuly.feed.v1.NewsService)
      printf '%s\n' "ListNews"
      printf '%s\n' "GetNewsArticle"
      printf '%s\n' "RecordNewsClick"
      printf '%s\n' "SendNewsFeedback"
      printf '%s\n' "ListNewsTags"
      printf '%s\n' "ResetNewsInterests"
      printf '%s\n' "ListNewsSources"
      printf '%s\n' "GetNewsTrainingConsent"
      printf '%s\n' "SetNewsTrainingConsent"
      ;;
    tokuly.feed.v1.RecapService)
      printf '%s\n' "GetRecap"
      ;;
    tokuly.geo.v1.FootprintService)
      printf '%s\n' "GetCells"
      printf '%s\n' "GetStats"
      printf '%s\n' "GetLeaderboard"
      printf '%s\n' "GetRecap"
      ;;
    tokuly.geo.v1.HistoryService)
      printf '%s\n' "ListVisits"
      printf '%s\n' "ListActiveDays"
      printf '%s\n' "GetDay"
      printf '%s\n' "GetRoute"
      printf '%s\n' "SetDayMemo"
      printf '%s\n' "ListNights"
      printf '%s\n' "GetStats"
      printf '%s\n' "DeleteHistory"
      ;;
    tokuly.geo.v1.ImportService)
      printf '%s\n' "StartImport"
      printf '%s\n' "GetImport"
      printf '%s\n' "ListImports"
      printf '%s\n' "SetImportShared"
      printf '%s\n' "CancelImport"
      printf '%s\n' "UndoImport"
      ;;
    tokuly.geo.v1.LocationService)
      printf '%s\n' "ReportLocations"
      printf '%s\n' "StopSharing"
      printf '%s\n' "ListFriendLocations"
      printf '%s\n' "WatchFriendLocations"
      printf '%s\n' "GetMyLocation"
      printf '%s\n' "GetGhostSettings"
      printf '%s\n' "SetGhostMode"
      printf '%s\n' "ListGatherings"
      printf '%s\n' "CreateLiveShare"
      printf '%s\n' "ListLiveShares"
      printf '%s\n' "RevokeLiveShare"
      printf '%s\n' "GetLiveShare"
      printf '%s\n' "WatchLiveShare"
      ;;
    tokuly.geo.v1.PlaceService)
      printf '%s\n' "ListMyPlaces"
      printf '%s\n' "CreatePlace"
      printf '%s\n' "UpdatePlace"
      printf '%s\n' "DeletePlace"
      printf '%s\n' "GetPlace"
      printf '%s\n' "SearchPlaces"
      printf '%s\n' "ListPlaceSuggestions"
      printf '%s\n' "DismissPlaceSuggestion"
      printf '%s\n' "SavePlace"
      printf '%s\n' "UnsavePlace"
      printf '%s\n' "ListSavedPlaces"
      printf '%s\n' "ReverseGeocode"
      printf '%s\n' "CheckIn"
      ;;
    tokuly.geo.v1.SafetyService)
      printf '%s\n' "CreatePlaceAlert"
      printf '%s\n' "RespondPlaceAlert"
      printf '%s\n' "ListPlaceAlerts"
      printf '%s\n' "DeletePlaceAlert"
      printf '%s\n' "TriggerSos"
      printf '%s\n' "ResolveSos"
      printf '%s\n' "GetActiveSos"
      ;;
    tokuly.geo.v1.TripService)
      printf '%s\n' "StartTrip"
      printf '%s\n' "EndTrip"
      printf '%s\n' "GetTrip"
      printf '%s\n' "ListActiveTrips"
      printf '%s\n' "GetDirections"
      ;;
    tokuly.identity.v1.AccountService)
      printf '%s\n' "GetMe"
      printf '%s\n' "UpdateProfile"
      printf '%s\n' "SetStatus"
      printf '%s\n' "GetSettings"
      printf '%s\n' "UpdateSettings"
      printf '%s\n' "SetBirthdate"
      printf '%s\n' "ChangePassword"
      printf '%s\n' "ChangeEmail"
      printf '%s\n' "ListSessions"
      printf '%s\n' "RevokeSession"
      printf '%s\n' "ListPasskeys"
      printf '%s\n' "DeletePasskey"
      printf '%s\n' "BeginTotpSetup"
      printf '%s\n' "EnableTotp"
      printf '%s\n' "DisableTotp"
      printf '%s\n' "ListSecurityEvents"
      printf '%s\n' "RequestAccountDeletion"
      printf '%s\n' "CancelAccountDeletion"
      printf '%s\n' "RequestDataExport"
      printf '%s\n' "ListDataExports"
      printf '%s\n' "ListConnections"
      printf '%s\n' "BeginConnection"
      printf '%s\n' "FinishConnection"
      printf '%s\n' "DeleteConnection"
      printf '%s\n' "UpdateProfileExtras"
      printf '%s\n' "PinSong"
      printf '%s\n' "RecheckProfileLinks"
      ;;
    tokuly.identity.v1.AuthService)
      printf '%s\n' "SignUp"
      printf '%s\n' "SignIn"
      printf '%s\n' "RefreshToken"
      printf '%s\n' "SignOut"
      printf '%s\n' "CheckHandle"
      printf '%s\n' "GetAuthCapabilities"
      printf '%s\n' "BeginPasskeyRegistration"
      printf '%s\n' "FinishPasskeyRegistration"
      printf '%s\n' "BeginPasskeySignIn"
      printf '%s\n' "FinishPasskeySignIn"
      printf '%s\n' "RequestEmailVerification"
      printf '%s\n' "VerifyEmail"
      printf '%s\n' "RequestPasswordReset"
      printf '%s\n' "ResetPassword"
      printf '%s\n' "StartDeviceLogin"
      printf '%s\n' "PollDeviceLogin"
      printf '%s\n' "GetDeviceLogin"
      printf '%s\n' "ApproveDeviceLogin"
      printf '%s\n' "ListDeviceAccounts"
      printf '%s\n' "SwitchAccount"
      printf '%s\n' "RemoveDeviceAccount"
      printf '%s\n' "CreateWebHandoff"
      ;;
    tokuly.identity.v1.ProfileService)
      printf '%s\n' "GetProfile"
      printf '%s\n' "BatchGetUsers"
      printf '%s\n' "SearchUsers"
      printf '%s\n' "RecordProfileView"
      printf '%s\n' "GetProfileViews"
      printf '%s\n' "ListProfilePrompts"
      printf '%s\n' "SuggestProfileTags"
      ;;
    tokuly.live.v1.ClipService)
      printf '%s\n' "CreateClip"
      printf '%s\n' "GetClip"
      printf '%s\n' "UpdateClip"
      printf '%s\n' "DeleteClip"
      printf '%s\n' "ListClips"
      ;;
    tokuly.live.v1.LiveAnalyticsService)
      printf '%s\n' "GetRealtimeStats"
      printf '%s\n' "GetStreamAnalytics"
      printf '%s\n' "ListStreamReports"
      ;;
    tokuly.live.v1.LiveChatService)
      printf '%s\n' "SendChatMessage"
      printf '%s\n' "ListChatMessages"
      printf '%s\n' "ListChatReplay"
      printf '%s\n' "DeleteChatMessage"
      printf '%s\n' "PinChatMessage"
      printf '%s\n' "UnpinChatMessage"
      printf '%s\n' "UpdateChatSettings"
      printf '%s\n' "GetBannedWords"
      printf '%s\n' "SetBannedWords"
      printf '%s\n' "RestrictChatUser"
      printf '%s\n' "UnrestrictChatUser"
      printf '%s\n' "ListChatRestrictions"
      printf '%s\n' "AddModerator"
      printf '%s\n' "RemoveModerator"
      printf '%s\n' "ListModerators"
      ;;
    tokuly.live.v1.LiveGiftService)
      printf '%s\n' "GetGiftTiers"
      printf '%s\n' "SendGift"
      printf '%s\n' "ListSentGifts"
      printf '%s\n' "ListReceivedGifts"
      printf '%s\n' "ListTopSupporters"
      ;;
    tokuly.live.v1.LivePollService)
      printf '%s\n' "CreatePoll"
      printf '%s\n' "VotePoll"
      printf '%s\n' "EndPoll"
      printf '%s\n' "ListPolls"
      ;;
    tokuly.live.v1.LiveStreamService)
      printf '%s\n' "CreateStream"
      printf '%s\n' "UpdateStream"
      printf '%s\n' "DeleteStream"
      printf '%s\n' "GetStream"
      printf '%s\n' "ListChannelStreams"
      printf '%s\n' "ListLiveStreams"
      printf '%s\n' "ListUpcomingStreams"
      printf '%s\n' "ListSubscribedStreams"
      printf '%s\n' "ListFriendStreams"
      printf '%s\n' "GetIngestInfo"
      printf '%s\n' "RotateStreamKey"
      printf '%s\n' "StartStream"
      printf '%s\n' "EndStream"
      printf '%s\n' "SetReminder"
      printf '%s\n' "ReportWatching"
      printf '%s\n' "ListViewers"
      printf '%s\n' "RaidStream"
      printf '%s\n' "GetRaidSettings"
      printf '%s\n' "SetRaidSettings"
      ;;
    tokuly.live.v1.OverlayService)
      printf '%s\n' "ListOverlayPresets"
      printf '%s\n' "ListOverlays"
      printf '%s\n' "CreateOverlay"
      printf '%s\n' "UpdateOverlay"
      printf '%s\n' "DeleteOverlay"
      printf '%s\n' "RotateOverlayToken"
      printf '%s\n' "GetOverlay"
      printf '%s\n' "SendTestAlert"
      ;;
    tokuly.media.v1.MediaService)
      printf '%s\n' "CreateUpload"
      printf '%s\n' "GetUploadParts"
      printf '%s\n' "CompleteUpload"
      printf '%s\n' "AbortUpload"
      printf '%s\n' "GetAsset"
      printf '%s\n' "BatchGetAssets"
      printf '%s\n' "WatchAsset"
      printf '%s\n' "DeleteAsset"
      printf '%s\n' "GetLinkPreview"
      ;;
    tokuly.moments.v1.MomentAdminService)
      printf '%s\n' "ListPromptRegions"
      printf '%s\n' "SendPromptNow"
      ;;
    tokuly.moments.v1.MomentReactionService)
      printf '%s\n' "React"
      printf '%s\n' "RemoveReaction"
      printf '%s\n' "ListReactions"
      printf '%s\n' "ListRealmojis"
      printf '%s\n' "SetRealmoji"
      printf '%s\n' "DeleteRealmoji"
      ;;
    tokuly.moments.v1.MomentService)
      printf '%s\n' "GetToday"
      printf '%s\n' "PostMoment"
      printf '%s\n' "DeleteMoment"
      printf '%s\n' "GetMoment"
      printf '%s\n' "ListFriendMoments"
      printf '%s\n' "ListMapMoments"
      printf '%s\n' "GetCalendar"
      printf '%s\n' "GetMomentSettings"
      printf '%s\n' "UpdateMomentSettings"
      ;;
    tokuly.notes.v1.AntennaService)
      printf '%s\n' "CreateAntenna"
      printf '%s\n' "UpdateAntenna"
      printf '%s\n' "DeleteAntenna"
      printf '%s\n' "GetAntenna"
      printf '%s\n' "ListAntennas"
      printf '%s\n' "GetAntennaTimeline"
      ;;
    tokuly.notes.v1.ClipService)
      printf '%s\n' "CreateClip"
      printf '%s\n' "UpdateClip"
      printf '%s\n' "DeleteClip"
      printf '%s\n' "GetClip"
      printf '%s\n' "ListClips"
      printf '%s\n' "AddNoteToClip"
      printf '%s\n' "RemoveNoteFromClip"
      printf '%s\n' "GetClipNotes"
      printf '%s\n' "ListNoteClips"
      ;;
    tokuly.notes.v1.NoteChannelService)
      printf '%s\n' "CreateChannel"
      printf '%s\n' "UpdateChannel"
      printf '%s\n' "ArchiveChannel"
      printf '%s\n' "GetChannel"
      printf '%s\n' "ListChannels"
      printf '%s\n' "FollowChannel"
      printf '%s\n' "UnfollowChannel"
      printf '%s\n' "AddChannelModerator"
      printf '%s\n' "RemoveChannelModerator"
      printf '%s\n' "ListChannelModerators"
      printf '%s\n' "PinChannelNote"
      printf '%s\n' "UnpinChannelNote"
      printf '%s\n' "RemoveChannelNote"
      printf '%s\n' "GetChannelTimeline"
      ;;
    tokuly.notes.v1.NoteDraftService)
      printf '%s\n' "SaveDraft"
      printf '%s\n' "GetDraft"
      printf '%s\n' "ListDrafts"
      printf '%s\n' "DeleteDraft"
      printf '%s\n' "PublishDraft"
      ;;
    tokuly.notes.v1.NoteListService)
      printf '%s\n' "CreateList"
      printf '%s\n' "UpdateList"
      printf '%s\n' "DeleteList"
      printf '%s\n' "GetList"
      printf '%s\n' "ListLists"
      printf '%s\n' "ListFollowedLists"
      printf '%s\n' "ListListsContainingMe"
      printf '%s\n' "AddListMembers"
      printf '%s\n' "RemoveListMembers"
      printf '%s\n' "ListListMembers"
      printf '%s\n' "LeaveList"
      printf '%s\n' "FollowList"
      printf '%s\n' "UnfollowList"
      printf '%s\n' "GetListTimeline"
      ;;
    tokuly.notes.v1.NoteMuteService)
      printf '%s\n' "GetMuteSettings"
      printf '%s\n' "UpdateMutedWords"
      printf '%s\n' "MuteThread"
      printf '%s\n' "UnmuteThread"
      printf '%s\n' "HideRenotesFrom"
      printf '%s\n' "ShowRenotesFrom"
      ;;
    tokuly.notes.v1.NoteService)
      printf '%s\n' "GetNoteRules"
      printf '%s\n' "AgreeToNoteRules"
      printf '%s\n' "CreateNote"
      printf '%s\n' "DeleteNote"
      printf '%s\n' "SetNoteVisibility"
      printf '%s\n' "PinNote"
      printf '%s\n' "UnpinNote"
      printf '%s\n' "EditNote"
      printf '%s\n' "ListNoteEdits"
      printf '%s\n' "RedraftNote"
      printf '%s\n' "VotePoll"
      printf '%s\n' "GetNoteAnalytics"
      printf '%s\n' "GetNote"
      printf '%s\n' "BatchGetNotes"
      printf '%s\n' "GetNoteThread"
      printf '%s\n' "ListNoteQuotes"
      printf '%s\n' "RecordNoteViews"
      printf '%s\n' "LikeNote"
      printf '%s\n' "UnlikeNote"
      printf '%s\n' "RenoteNote"
      printf '%s\n' "UndoRenote"
      printf '%s\n' "ListNoteLikers"
      printf '%s\n' "ListNoteRenoters"
      printf '%s\n' "GetHomeTimeline"
      printf '%s\n' "GetFollowingTimeline"
      printf '%s\n' "GetGlobalTimeline"
      printf '%s\n' "GetUserTimeline"
      printf '%s\n' "GetHashtagTimeline"
      printf '%s\n' "GetMentionsTimeline"
      printf '%s\n' "ListTrendingHashtags"
      printf '%s\n' "ListTrendingNotes"
      printf '%s\n' "SearchHashtags"
      ;;
    tokuly.notes.v1.StoryService)
      printf '%s\n' "CreateStory"
      printf '%s\n' "DeleteStory"
      printf '%s\n' "GetStory"
      printf '%s\n' "GetStoryTray"
      printf '%s\n' "ListUserStories"
      printf '%s\n' "MarkStoryViewed"
      printf '%s\n' "ListStoryViewers"
      printf '%s\n' "ReactToStory"
      printf '%s\n' "RemoveStoryReaction"
      printf '%s\n' "GetStoryCalendar"
      printf '%s\n' "ListArchivedStories"
      printf '%s\n' "CreateHighlight"
      printf '%s\n' "UpdateHighlight"
      printf '%s\n' "DeleteHighlight"
      printf '%s\n' "ReorderHighlights"
      printf '%s\n' "ListHighlights"
      printf '%s\n' "GetHighlight"
      ;;
    tokuly.notify.v1.InboxService)
      printf '%s\n' "ListNotifications"
      printf '%s\n' "GetUnreadCount"
      printf '%s\n' "MarkRead"
      printf '%s\n' "DeleteNotifications"
      printf '%s\n' "ClearNotifications"
      ;;
    tokuly.notify.v1.PreferencesService)
      printf '%s\n' "GetPreferences"
      printf '%s\n' "UpdatePreferences"
      printf '%s\n' "PausePush"
      printf '%s\n' "ResumePush"
      printf '%s\n' "MuteUser"
      printf '%s\n' "UnmuteUser"
      printf '%s\n' "ListMutedUsers"
      ;;
    tokuly.notify.v1.PushService)
      printf '%s\n' "GetPushConfig"
      printf '%s\n' "RegisterDevice"
      printf '%s\n' "UnregisterDevice"
      printf '%s\n' "ListDevices"
      printf '%s\n' "SendTestPush"
      ;;
    tokuly.plans.v1.AnniversaryService)
      printf '%s\n' "CreateCountdown"
      printf '%s\n' "UpdateCountdown"
      printf '%s\n' "DeleteCountdown"
      printf '%s\n' "GetCountdown"
      printf '%s\n' "ListCountdowns"
      printf '%s\n' "StartFriendshipCounter"
      printf '%s\n' "InviteCouple"
      printf '%s\n' "RespondCoupleInvite"
      printf '%s\n' "UpdateAnniversary"
      printf '%s\n' "EndAnniversary"
      printf '%s\n' "ListAnniversaries"
      printf '%s\n' "ListBirthdays"
      printf '%s\n' "GetPlansSettings"
      printf '%s\n' "UpdatePlansSettings"
      ;;
    tokuly.plans.v1.CalendarService)
      printf '%s\n' "GetCalendar"
      ;;
    tokuly.plans.v1.FreeService)
      printf '%s\n' "SetFreeStatus"
      printf '%s\n' "ClearFreeStatus"
      printf '%s\n' "GetFreeStatus"
      printf '%s\n' "ListFreeFriends"
      printf '%s\n' "AnswerFreeStatus"
      printf '%s\n' "ListFreeAnswers"
      printf '%s\n' "SetFreeAlert"
      printf '%s\n' "ListFreeAlerts"
      ;;
    tokuly.plans.v1.PlanService)
      printf '%s\n' "CreatePlan"
      printf '%s\n' "GetPlan"
      printf '%s\n' "UpdatePlan"
      printf '%s\n' "CancelPlan"
      printf '%s\n' "ListPlans"
      printf '%s\n' "InviteToPlan"
      printf '%s\n' "RemovePlanParticipant"
      printf '%s\n' "LeavePlan"
      printf '%s\n' "SetPlanRole"
      printf '%s\n' "RespondToPlan"
      printf '%s\n' "AddChecklistItem"
      printf '%s\n' "UpdateChecklistItem"
      printf '%s\n' "RemoveChecklistItem"
      printf '%s\n' "AddExpense"
      printf '%s\n' "UpdateExpense"
      printf '%s\n' "RemoveExpense"
      printf '%s\n' "ListExpenses"
      printf '%s\n' "GetSplit"
      printf '%s\n' "SettleTransfer"
      printf '%s\n' "RemoveSettlement"
      ;;
    tokuly.plans.v1.PollService)
      printf '%s\n' "CreatePoll"
      printf '%s\n' "GetPoll"
      printf '%s\n' "UpdatePoll"
      printf '%s\n' "ListPolls"
      printf '%s\n' "InviteToPoll"
      printf '%s\n' "AnswerPoll"
      printf '%s\n' "ClosePoll"
      printf '%s\n' "ReopenPoll"
      printf '%s\n' "FinalizePoll"
      printf '%s\n' "DeletePoll"
      printf '%s\n' "LeavePoll"
      printf '%s\n' "RemovePollParticipant"
      printf '%s\n' "RemindPollParticipants"
      ;;
    tokuly.quest.v1.BadgeService)
      printf '%s\n' "ListBadgeCatalog"
      printf '%s\n' "GetBadge"
      printf '%s\n' "ListUserBadges"
      printf '%s\n' "SetShowcase"
      printf '%s\n' "SetTitle"
      ;;
    tokuly.quest.v1.LeaderboardService)
      printf '%s\n' "ListLeaderboards"
      printf '%s\n' "GetLeaderboard"
      printf '%s\n' "GetSeason"
      printf '%s\n' "ListSeasonResults"
      ;;
    tokuly.quest.v1.MissionService)
      printf '%s\n' "ListMissions"
      printf '%s\n' "ClaimMission"
      printf '%s\n' "RerollMission"
      ;;
    tokuly.quest.v1.QuestAdminService)
      printf '%s\n' "AwardBadge"
      printf '%s\n' "RevokeBadge"
      printf '%s\n' "ListBadgeActions"
      ;;
    tokuly.quest.v1.QuestService)
      printf '%s\n' "GetProgress"
      printf '%s\n' "ListXpHistory"
      printf '%s\n' "ListEarningRules"
      printf '%s\n' "GetProfile"
      printf '%s\n' "GetPreferences"
      printf '%s\n' "UpdatePreferences"
      ;;
    tokuly.quest.v1.StreakService)
      printf '%s\n' "ListStreaks"
      printf '%s\n' "GetStreak"
      printf '%s\n' "RestoreStreak"
      ;;
    tokuly.realtime.v1.RealtimeService)
      printf '%s\n' "GetEndpoints"
      ;;
    tokuly.school.v1.AssignmentService)
      printf '%s\n' "ListAssignments"
      printf '%s\n' "CreateAssignment"
      printf '%s\n' "UpdateAssignment"
      printf '%s\n' "DeleteAssignment"
      ;;
    tokuly.school.v1.ExamService)
      printf '%s\n' "ListExams"
      printf '%s\n' "GetExam"
      printf '%s\n' "CreateExam"
      printf '%s\n' "UpdateExam"
      printf '%s\n' "DeleteExam"
      printf '%s\n' "PutExamSubject"
      printf '%s\n' "DeleteExamSubject"
      printf '%s\n' "SetExamResult"
      ;;
    tokuly.school.v1.SchoolService)
      printf '%s\n' "GetSchoolSettings"
      printf '%s\n' "UpdateSchoolSettings"
      ;;
    tokuly.school.v1.StudyRoomService)
      printf '%s\n' "CreateStudyRoom"
      printf '%s\n' "GetStudyRoom"
      printf '%s\n' "UpdateStudyRoom"
      printf '%s\n' "CloseStudyRoom"
      printf '%s\n' "ListStudyRooms"
      printf '%s\n' "JoinStudyRoom"
      printf '%s\n' "LeaveStudyRoom"
      printf '%s\n' "SetStudyRoomSubject"
      printf '%s\n' "ControlStudyRoomTimer"
      printf '%s\n' "SendStudyRoomReaction"
      printf '%s\n' "InviteToStudyRoom"
      printf '%s\n' "UninviteFromStudyRoom"
      printf '%s\n' "RemoveStudyRoomMember"
      ;;
    tokuly.school.v1.StudyService)
      printf '%s\n' "StartStudySession"
      printf '%s\n' "PauseStudySession"
      printf '%s\n' "ResumeStudySession"
      printf '%s\n' "StopStudySession"
      printf '%s\n' "HeartbeatStudySession"
      printf '%s\n' "SkipStudyPhase"
      printf '%s\n' "GetCurrentStudySession"
      printf '%s\n' "LogStudySession"
      printf '%s\n' "UpdateStudySession"
      printf '%s\n' "DeleteStudySession"
      printf '%s\n' "ListStudySessions"
      printf '%s\n' "GetStudySummary"
      printf '%s\n' "GetStudyProgress"
      printf '%s\n' "GetStudyHeatmap"
      printf '%s\n' "ListStudyingFriends"
      printf '%s\n' "GetStudyRanking"
      printf '%s\n' "CheerStudy"
      printf '%s\n' "ListStudyCheers"
      ;;
    tokuly.school.v1.TimetableService)
      printf '%s\n' "ListLayoutPresets"
      printf '%s\n' "ListSubjects"
      printf '%s\n' "CreateSubject"
      printf '%s\n' "UpdateSubject"
      printf '%s\n' "DeleteSubject"
      printf '%s\n' "ListTerms"
      printf '%s\n' "GetTerm"
      printf '%s\n' "CreateTerm"
      printf '%s\n' "UpdateTerm"
      printf '%s\n' "DeleteTerm"
      printf '%s\n' "PutTimetableEntries"
      printf '%s\n' "DeleteTimetableEntries"
      printf '%s\n' "CreateTimetableChange"
      printf '%s\n' "DeleteTimetableChange"
      printf '%s\n' "CreateDayOverride"
      printf '%s\n' "DeleteDayOverride"
      printf '%s\n' "GetDay"
      printf '%s\n' "ListDays"
      printf '%s\n' "GetNow"
      printf '%s\n' "ListFriendTimetables"
      printf '%s\n' "GetFriendTimetable"
      printf '%s\n' "CopyFriendTimetable"
      printf '%s\n' "FindCommonFreePeriods"
      ;;
    tokuly.search.v1.SearchAdminService)
      printf '%s\n' "GetIndexStats"
      printf '%s\n' "Reindex"
      printf '%s\n' "DeleteDocument"
      printf '%s\n' "ListBlockedTerms"
      printf '%s\n' "AddBlockedTerm"
      printf '%s\n' "RemoveBlockedTerm"
      printf '%s\n' "ListSynonymGroups"
      printf '%s\n' "SaveSynonymGroup"
      printf '%s\n' "DeleteSynonymGroup"
      ;;
    tokuly.search.v1.SearchService)
      printf '%s\n' "Search"
      printf '%s\n' "Suggest"
      printf '%s\n' "GetTrending"
      printf '%s\n' "ListRecentSearches"
      printf '%s\n' "DeleteRecentSearch"
      printf '%s\n' "ClearRecentSearches"
      printf '%s\n' "SetHistoryPaused"
      ;;
    tokuly.shorts.v1.ShortAnalyticsService)
      printf '%s\n' "GetShortAnalytics"
      printf '%s\n' "GetChannelShortsAnalytics"
      ;;
    tokuly.shorts.v1.ShortDiscoveryService)
      printf '%s\n' "ListChannelShorts"
      printf '%s\n' "ListUserShorts"
      printf '%s\n' "GetHashtag"
      printf '%s\n' "ListHashtagShorts"
      printf '%s\n' "ListTrendingHashtags"
      printf '%s\n' "SuggestHashtags"
      printf '%s\n' "GetSound"
      printf '%s\n' "ListSoundShorts"
      printf '%s\n' "SuggestSounds"
      ;;
    tokuly.shorts.v1.ShortFeedService)
      printf '%s\n' "GetForYouFeed"
      printf '%s\n' "GetFollowingFeed"
      printf '%s\n' "GetFriendsFeed"
      printf '%s\n' "ReportPlayback"
      printf '%s\n' "MarkNotInterested"
      printf '%s\n' "UndoNotInterested"
      ;;
    tokuly.shorts.v1.ShortService)
      printf '%s\n' "CreateShort"
      printf '%s\n' "UpdateShort"
      printf '%s\n' "DeleteShort"
      printf '%s\n' "GetShort"
      printf '%s\n' "BatchGetShorts"
      printf '%s\n' "ListMyShorts"
      printf '%s\n' "PinShort"
      printf '%s\n' "UnpinShort"
      printf '%s\n' "SaveShort"
      printf '%s\n' "UnsaveShort"
      printf '%s\n' "ListSavedShorts"
      printf '%s\n' "ListLikedShorts"
      printf '%s\n' "ShareShort"
      printf '%s\n' "ListRemixes"
      ;;
    tokuly.social.v1.CircleService)
      printf '%s\n' "ListCircles"
      printf '%s\n' "GetCircle"
      printf '%s\n' "CreateCircle"
      printf '%s\n' "UpdateCircle"
      printf '%s\n' "DeleteCircle"
      printf '%s\n' "ReorderCircles"
      printf '%s\n' "AddCircleMembers"
      printf '%s\n' "RemoveCircleMembers"
      printf '%s\n' "ListCircleMembers"
      printf '%s\n' "ListCircleCandidates"
      ;;
    tokuly.social.v1.FollowService)
      printf '%s\n' "Follow"
      printf '%s\n' "Unfollow"
      printf '%s\n' "RemoveFollower"
      printf '%s\n' "ListFollowRequests"
      printf '%s\n' "RespondFollowRequest"
      printf '%s\n' "CancelFollowRequest"
      printf '%s\n' "ListFollows"
      printf '%s\n' "GetFollowSummary"
      printf '%s\n' "UpdateFollowPrefs"
      printf '%s\n' "GetFollowSettings"
      printf '%s\n' "UpdateFollowSettings"
      printf '%s\n' "ListFollowSuggestions"
      printf '%s\n' "DismissFollowSuggestion"
      ;;
    tokuly.social.v1.FriendService)
      printf '%s\n' "SendFriendRequest"
      printf '%s\n' "CancelFriendRequest"
      printf '%s\n' "RespondFriendRequest"
      printf '%s\n' "ListFriendRequests"
      printf '%s\n' "ListFriends"
      printf '%s\n' "RemoveFriend"
      printf '%s\n' "GetFriendship"
      printf '%s\n' "UpdateFriendPrefs"
      printf '%s\n' "ListBestFriends"
      printf '%s\n' "ListSuggestions"
      printf '%s\n' "DismissSuggestion"
      printf '%s\n' "MatchContacts"
      printf '%s\n' "BlockUser"
      printf '%s\n' "UnblockUser"
      printf '%s\n' "ListBlockedUsers"
      printf '%s\n' "GetMyInvite"
      printf '%s\n' "ResetMyInvite"
      printf '%s\n' "ResolveInvite"
      printf '%s\n' "ListIntros"
      printf '%s\n' "DiscoverNearby"
      ;;
    tokuly.social.v1.InteractionService)
      printf '%s\n' "Bump"
      printf '%s\n' "ListBumps"
      printf '%s\n' "Buzz"
      printf '%s\n' "Knock"
      printf '%s\n' "SendMapReaction"
      printf '%s\n' "ListPendingMapReactions"
      printf '%s\n' "AckMapReactions"
      printf '%s\n' "RecordMapView"
      printf '%s\n' "GetMapViews"
      ;;
    tokuly.spaces.v1.HangoutService)
      printf '%s\n' "CreateHangout"
      printf '%s\n' "UpdateHangout"
      printf '%s\n' "DeleteHangout"
      printf '%s\n' "GetHangout"
      printf '%s\n' "ListHangouts"
      printf '%s\n' "InviteToHangout"
      printf '%s\n' "RespondToHangoutInvite"
      printf '%s\n' "RemoveHangoutMember"
      printf '%s\n' "QuitHangout"
      printf '%s\n' "TransferHangout"
      printf '%s\n' "SetHangoutMuted"
      printf '%s\n' "JoinHangout"
      printf '%s\n' "LeaveHangout"
      ;;
    tokuly.spaces.v1.SpaceService)
      printf '%s\n' "GetSpacesConfig"
      printf '%s\n' "CreateSpace"
      printf '%s\n' "UpdateSpace"
      printf '%s\n' "StartSpace"
      printf '%s\n' "CancelSpace"
      printf '%s\n' "EndSpace"
      printf '%s\n' "DeleteSpace"
      printf '%s\n' "GetSpace"
      printf '%s\n' "JoinSpace"
      printf '%s\n' "LeaveSpace"
      printf '%s\n' "ListParticipants"
      printf '%s\n' "SetHandRaised"
      printf '%s\n' "InviteToStage"
      printf '%s\n' "RespondToStageInvite"
      printf '%s\n' "MoveToAudience"
      printf '%s\n' "SetCohost"
      printf '%s\n' "TransferHost"
      printf '%s\n' "MuteSpeaker"
      printf '%s\n' "RemoveParticipant"
      printf '%s\n' "UnbanUser"
      printf '%s\n' "ListBans"
      printf '%s\n' "SendReaction"
      printf '%s\n' "SetPin"
      printf '%s\n' "InviteToSpace"
      printf '%s\n' "RevokeSpaceInvite"
      printf '%s\n' "ListSpaceInvites"
      printf '%s\n' "SetReminder"
      printf '%s\n' "ListLiveSpaces"
      printf '%s\n' "ListUpcomingSpaces"
      printf '%s\n' "ListMySpaces"
      printf '%s\n' "ListPopularTags"
      printf '%s\n' "ListFriendsInRooms"
      ;;
    tokuly.stamp.v1.StampLibraryService)
      printf '%s\n' "GetLibrary"
      printf '%s\n' "ListInstalledPacks"
      printf '%s\n' "InstallPack"
      printf '%s\n' "UninstallPack"
      printf '%s\n' "ReorderInstalledPacks"
      printf '%s\n' "PurchasePack"
      printf '%s\n' "ListPurchasedPacks"
      printf '%s\n' "ListFavoriteStamps"
      printf '%s\n' "FavoriteStamp"
      printf '%s\n' "UnfavoriteStamp"
      printf '%s\n' "ListRecentStamps"
      printf '%s\n' "ClearRecentStamps"
      printf '%s\n' "SaveStamp"
      printf '%s\n' "CutOutSubject"
      printf '%s\n' "CreatePersonalStamp"
      printf '%s\n' "ListPersonalStamps"
      printf '%s\n' "UpdatePersonalStamp"
      printf '%s\n' "DeletePersonalStamp"
      printf '%s\n' "ReorderPersonalStamps"
      printf '%s\n' "SearchLibraryStamps"
      printf '%s\n' "ListUsageLog"
      ;;
    tokuly.stamp.v1.StampReviewService)
      printf '%s\n' "ListReviewQueue"
      printf '%s\n' "ApprovePack"
      printf '%s\n' "RejectPack"
      printf '%s\n' "SetCreatorTrusted"
      printf '%s\n' "GetCreatorTrusted"
      printf '%s\n' "SetPackFeatured"
      ;;
    tokuly.stamp.v1.StampStoreService)
      printf '%s\n' "GetStoreHome"
      printf '%s\n' "ListStorePacks"
      printf '%s\n' "SearchPacks"
      printf '%s\n' "ListPopularTags"
      printf '%s\n' "ListCreatorPacks"
      printf '%s\n' "GetPack"
      printf '%s\n' "GetStamp"
      ;;
    tokuly.stamp.v1.StampStudioService)
      printf '%s\n' "GetCreatorProfile"
      printf '%s\n' "ListMyPacks"
      printf '%s\n' "CreatePack"
      printf '%s\n' "UpdatePack"
      printf '%s\n' "DeletePack"
      printf '%s\n' "AddStamps"
      printf '%s\n' "UpdateStamp"
      printf '%s\n' "RemoveStamp"
      printf '%s\n' "ReorderStamps"
      printf '%s\n' "SubmitPack"
      printf '%s\n' "UnpublishPack"
      printf '%s\n' "GetPackStats"
      ;;
    tokuly.video.v1.ChannelService)
      printf '%s\n' "CreateChannel"
      printf '%s\n' "UpdateChannel"
      printf '%s\n' "DeleteChannel"
      printf '%s\n' "ListMyChannels"
      printf '%s\n' "SetDefaultChannel"
      printf '%s\n' "CheckChannelHandle"
      printf '%s\n' "GetChannel"
      printf '%s\n' "GetChannelPage"
      printf '%s\n' "ListChannelVideos"
      printf '%s\n' "Subscribe"
      printf '%s\n' "Unsubscribe"
      printf '%s\n' "ListSubscriptions"
      printf '%s\n' "ListSubscribers"
      printf '%s\n' "ListRecommendedChannels"
      ;;
    tokuly.video.v1.PlaybackService)
      printf '%s\n' "StartPlayback"
      printf '%s\n' "ReportPlayback"
      printf '%s\n' "ListWatchHistory"
      printf '%s\n' "RemoveWatchHistoryItem"
      printf '%s\n' "ClearWatchHistory"
      printf '%s\n' "GetWatchHistorySettings"
      printf '%s\n' "SetWatchHistoryPaused"
      ;;
    tokuly.video.v1.PlaylistService)
      printf '%s\n' "CreatePlaylist"
      printf '%s\n' "UpdatePlaylist"
      printf '%s\n' "DeletePlaylist"
      printf '%s\n' "GetPlaylist"
      printf '%s\n' "ListMyPlaylists"
      printf '%s\n' "ListChannelPlaylists"
      printf '%s\n' "ListPlaylistItems"
      printf '%s\n' "AddPlaylistItem"
      printf '%s\n' "RemovePlaylistItem"
      printf '%s\n' "MovePlaylistItem"
      ;;
    tokuly.video.v1.StudioAnalyticsService)
      printf '%s\n' "GetChannelAnalytics"
      printf '%s\n' "GetVideoAnalytics"
      printf '%s\n' "GetRealtimeAnalytics"
      ;;
    tokuly.video.v1.VideoFeedService)
      printf '%s\n' "GetHomeFeed"
      printf '%s\n' "GetSubscriptionsFeed"
      printf '%s\n' "ListTrending"
      printf '%s\n' "ListRelatedVideos"
      printf '%s\n' "MarkNotInterested"
      printf '%s\n' "UndoNotInterested"
      ;;
    tokuly.video.v1.VideoService)
      printf '%s\n' "CreateVideo"
      printf '%s\n' "UpdateVideo"
      printf '%s\n' "PublishVideo"
      printf '%s\n' "UnpublishVideo"
      printf '%s\n' "DeleteVideo"
      printf '%s\n' "GetVideo"
      printf '%s\n' "BatchGetVideos"
      printf '%s\n' "ListStudioVideos"
      printf '%s\n' "RateVideo"
      printf '%s\n' "SuggestGames"
      printf '%s\n' "AddSubtitle"
      printf '%s\n' "UpdateSubtitle"
      printf '%s\n' "DeleteSubtitle"
      printf '%s\n' "ListSubtitles"
      ;;
    tokuly.video.v1.WatchPartyService)
      printf '%s\n' "CreateParty"
      printf '%s\n' "PreviewParty"
      printf '%s\n' "JoinParty"
      printf '%s\n' "GetParty"
      printf '%s\n' "HeartbeatParty"
      printf '%s\n' "LeaveParty"
      printf '%s\n' "SetPartyPlayback"
      printf '%s\n' "SetPartyVideo"
      printf '%s\n' "SetPartyMemberRole"
      printf '%s\n' "RemovePartyMember"
      printf '%s\n' "UpdateParty"
      printf '%s\n' "SendPartyMessage"
      printf '%s\n' "InviteToParty"
      printf '%s\n' "EndParty"
      ;;
    tokuly.wallet.v1.EarningsService)
      printf '%s\n' "GetEarningsSummary"
      printf '%s\n' "RequestPayout"
      printf '%s\n' "CancelPayoutRequest"
      printf '%s\n' "ListPayoutRequests"
      ;;
    tokuly.wallet.v1.WalletAdminService)
      printf '%s\n' "ListPayoutQueue"
      printf '%s\n' "GetPayoutRequest"
      printf '%s\n' "ApprovePayout"
      printf '%s\n' "RejectPayout"
      printf '%s\n' "MarkPayoutPaid"
      printf '%s\n' "GetUserWallet"
      printf '%s\n' "ListUserLedgerEntries"
      printf '%s\n' "AdjustBalance"
      printf '%s\n' "ListAdjustments"
      printf '%s\n' "ListAllCoinPackages"
      printf '%s\n' "SaveCoinPackage"
      ;;
    tokuly.wallet.v1.WalletService)
      printf '%s\n' "GetBalance"
      printf '%s\n' "ListLedgerEntries"
      printf '%s\n' "ListCoinPackages"
      printf '%s\n' "StartPurchase"
      printf '%s\n' "ConfirmPurchase"
      printf '%s\n' "CancelPurchase"
      printf '%s\n' "GetPurchase"
      printf '%s\n' "ListPurchases"
      printf '%s\n' "GetDailyBonus"
      printf '%s\n' "ClaimDailyBonus"
      printf '%s\n' "GetSpendingLimit"
      printf '%s\n' "SetSpendingLimit"
      ;;
    *) return 1 ;;
  esac
}

tokuly__rpc_path() {
  case "$1/$2" in
    tokuly.admin.v1.AnnouncementService/ListAnnouncements) printf '%s\n' "/tokuly.admin.v1.AnnouncementService/ListAnnouncements" ;;
    tokuly.admin.v1.AnnouncementService/GetAnnouncement) printf '%s\n' "/tokuly.admin.v1.AnnouncementService/GetAnnouncement" ;;
    tokuly.admin.v1.AnnouncementService/ListManagedAnnouncements) printf '%s\n' "/tokuly.admin.v1.AnnouncementService/ListManagedAnnouncements" ;;
    tokuly.admin.v1.AnnouncementService/GetManagedAnnouncement) printf '%s\n' "/tokuly.admin.v1.AnnouncementService/GetManagedAnnouncement" ;;
    tokuly.admin.v1.AnnouncementService/CreateAnnouncement) printf '%s\n' "/tokuly.admin.v1.AnnouncementService/CreateAnnouncement" ;;
    tokuly.admin.v1.AnnouncementService/UpdateAnnouncement) printf '%s\n' "/tokuly.admin.v1.AnnouncementService/UpdateAnnouncement" ;;
    tokuly.admin.v1.AnnouncementService/PublishAnnouncement) printf '%s\n' "/tokuly.admin.v1.AnnouncementService/PublishAnnouncement" ;;
    tokuly.admin.v1.AnnouncementService/UnpublishAnnouncement) printf '%s\n' "/tokuly.admin.v1.AnnouncementService/UnpublishAnnouncement" ;;
    tokuly.admin.v1.AnnouncementService/DeleteAnnouncement) printf '%s\n' "/tokuly.admin.v1.AnnouncementService/DeleteAnnouncement" ;;
    tokuly.admin.v1.FeatureFlagService/ListFlags) printf '%s\n' "/tokuly.admin.v1.FeatureFlagService/ListFlags" ;;
    tokuly.admin.v1.FeatureFlagService/CreateFlag) printf '%s\n' "/tokuly.admin.v1.FeatureFlagService/CreateFlag" ;;
    tokuly.admin.v1.FeatureFlagService/UpdateFlag) printf '%s\n' "/tokuly.admin.v1.FeatureFlagService/UpdateFlag" ;;
    tokuly.admin.v1.FeatureFlagService/DeleteFlag) printf '%s\n' "/tokuly.admin.v1.FeatureFlagService/DeleteFlag" ;;
    tokuly.admin.v1.FeatureFlagService/EvaluateFlags) printf '%s\n' "/tokuly.admin.v1.FeatureFlagService/EvaluateFlags" ;;
    tokuly.admin.v1.ModerationService/ListCases) printf '%s\n' "/tokuly.admin.v1.ModerationService/ListCases" ;;
    tokuly.admin.v1.ModerationService/GetCase) printf '%s\n' "/tokuly.admin.v1.ModerationService/GetCase" ;;
    tokuly.admin.v1.ModerationService/GetReportedProfile) printf '%s\n' "/tokuly.admin.v1.ModerationService/GetReportedProfile" ;;
    tokuly.admin.v1.ModerationService/ListCaseReports) printf '%s\n' "/tokuly.admin.v1.ModerationService/ListCaseReports" ;;
    tokuly.admin.v1.ModerationService/AssignCase) printf '%s\n' "/tokuly.admin.v1.ModerationService/AssignCase" ;;
    tokuly.admin.v1.ModerationService/AddCaseNote) printf '%s\n' "/tokuly.admin.v1.ModerationService/AddCaseNote" ;;
    tokuly.admin.v1.ModerationService/ResolveCase) printf '%s\n' "/tokuly.admin.v1.ModerationService/ResolveCase" ;;
    tokuly.admin.v1.ModerationService/ReopenCase) printf '%s\n' "/tokuly.admin.v1.ModerationService/ReopenCase" ;;
    tokuly.admin.v1.ModerationService/TakedownContent) printf '%s\n' "/tokuly.admin.v1.ModerationService/TakedownContent" ;;
    tokuly.admin.v1.ModerationService/ListModerationActions) printf '%s\n' "/tokuly.admin.v1.ModerationService/ListModerationActions" ;;
    tokuly.admin.v1.ServerSettingsService/ListServerSettings) printf '%s\n' "/tokuly.admin.v1.ServerSettingsService/ListServerSettings" ;;
    tokuly.admin.v1.ServerSettingsService/UpdateServerSetting) printf '%s\n' "/tokuly.admin.v1.ServerSettingsService/UpdateServerSetting" ;;
    tokuly.admin.v1.ServerSettingsService/ExportServerSettings) printf '%s\n' "/tokuly.admin.v1.ServerSettingsService/ExportServerSettings" ;;
    tokuly.admin.v1.ServerSettingsService/ListServerSettingChanges) printf '%s\n' "/tokuly.admin.v1.ServerSettingsService/ListServerSettingChanges" ;;
    tokuly.admin.v1.SystemService/GetServerStats) printf '%s\n' "/tokuly.admin.v1.SystemService/GetServerStats" ;;
    tokuly.admin.v1.SystemService/ListAuditLog) printf '%s\n' "/tokuly.admin.v1.SystemService/ListAuditLog" ;;
    tokuly.admin.v1.SystemService/ListDeadLetters) printf '%s\n' "/tokuly.admin.v1.SystemService/ListDeadLetters" ;;
    tokuly.admin.v1.SystemService/RedriveDeadLetters) printf '%s\n' "/tokuly.admin.v1.SystemService/RedriveDeadLetters" ;;
    tokuly.admin.v1.UserAdminService/SearchUsers) printf '%s\n' "/tokuly.admin.v1.UserAdminService/SearchUsers" ;;
    tokuly.admin.v1.UserAdminService/GetUser) printf '%s\n' "/tokuly.admin.v1.UserAdminService/GetUser" ;;
    tokuly.admin.v1.UserAdminService/WarnUser) printf '%s\n' "/tokuly.admin.v1.UserAdminService/WarnUser" ;;
    tokuly.admin.v1.UserAdminService/SuspendUser) printf '%s\n' "/tokuly.admin.v1.UserAdminService/SuspendUser" ;;
    tokuly.admin.v1.UserAdminService/UnsuspendUser) printf '%s\n' "/tokuly.admin.v1.UserAdminService/UnsuspendUser" ;;
    tokuly.admin.v1.UserAdminService/SetUserVerified) printf '%s\n' "/tokuly.admin.v1.UserAdminService/SetUserVerified" ;;
    tokuly.admin.v1.UserAdminService/SetUserRoles) printf '%s\n' "/tokuly.admin.v1.UserAdminService/SetUserRoles" ;;
    tokuly.admin.v1.UserAdminService/RevokeUserSessions) printf '%s\n' "/tokuly.admin.v1.UserAdminService/RevokeUserSessions" ;;
    tokuly.ask.v1.AskModerationService/InspectQuestion) printf '%s\n' "/tokuly.ask.v1.AskModerationService/InspectQuestion" ;;
    tokuly.ask.v1.AskModerationService/InspectPromptResponse) printf '%s\n' "/tokuly.ask.v1.AskModerationService/InspectPromptResponse" ;;
    tokuly.ask.v1.AskModerationService/InspectFlame) printf '%s\n' "/tokuly.ask.v1.AskModerationService/InspectFlame" ;;
    tokuly.ask.v1.AskModerationService/ListPollQuestions) printf '%s\n' "/tokuly.ask.v1.AskModerationService/ListPollQuestions" ;;
    tokuly.ask.v1.AskModerationService/AddPollQuestion) printf '%s\n' "/tokuly.ask.v1.AskModerationService/AddPollQuestion" ;;
    tokuly.ask.v1.AskModerationService/SetPollQuestionEnabled) printf '%s\n' "/tokuly.ask.v1.AskModerationService/SetPollQuestionEnabled" ;;
    tokuly.ask.v1.ComplimentService/GetRound) printf '%s\n' "/tokuly.ask.v1.ComplimentService/GetRound" ;;
    tokuly.ask.v1.ComplimentService/Vote) printf '%s\n' "/tokuly.ask.v1.ComplimentService/Vote" ;;
    tokuly.ask.v1.ComplimentService/SkipPoll) printf '%s\n' "/tokuly.ask.v1.ComplimentService/SkipPoll" ;;
    tokuly.ask.v1.ComplimentService/ShufflePoll) printf '%s\n' "/tokuly.ask.v1.ComplimentService/ShufflePoll" ;;
    tokuly.ask.v1.ComplimentService/ListFlames) printf '%s\n' "/tokuly.ask.v1.ComplimentService/ListFlames" ;;
    tokuly.ask.v1.ComplimentService/GetFlameSummary) printf '%s\n' "/tokuly.ask.v1.ComplimentService/GetFlameSummary" ;;
    tokuly.ask.v1.ComplimentService/MarkFlamesSeen) printf '%s\n' "/tokuly.ask.v1.ComplimentService/MarkFlamesSeen" ;;
    tokuly.ask.v1.ComplimentService/BuyHint) printf '%s\n' "/tokuly.ask.v1.ComplimentService/BuyHint" ;;
    tokuly.ask.v1.ComplimentService/GetTopFlames) printf '%s\n' "/tokuly.ask.v1.ComplimentService/GetTopFlames" ;;
    tokuly.ask.v1.PromptService/CreatePrompt) printf '%s\n' "/tokuly.ask.v1.PromptService/CreatePrompt" ;;
    tokuly.ask.v1.PromptService/ClosePrompt) printf '%s\n' "/tokuly.ask.v1.PromptService/ClosePrompt" ;;
    tokuly.ask.v1.PromptService/DeletePrompt) printf '%s\n' "/tokuly.ask.v1.PromptService/DeletePrompt" ;;
    tokuly.ask.v1.PromptService/GetPrompt) printf '%s\n' "/tokuly.ask.v1.PromptService/GetPrompt" ;;
    tokuly.ask.v1.PromptService/ListPrompts) printf '%s\n' "/tokuly.ask.v1.PromptService/ListPrompts" ;;
    tokuly.ask.v1.PromptService/ListFriendPrompts) printf '%s\n' "/tokuly.ask.v1.PromptService/ListFriendPrompts" ;;
    tokuly.ask.v1.PromptService/RespondToPrompt) printf '%s\n' "/tokuly.ask.v1.PromptService/RespondToPrompt" ;;
    tokuly.ask.v1.PromptService/ListPromptResponses) printf '%s\n' "/tokuly.ask.v1.PromptService/ListPromptResponses" ;;
    tokuly.ask.v1.PromptService/ListPublishedResponses) printf '%s\n' "/tokuly.ask.v1.PromptService/ListPublishedResponses" ;;
    tokuly.ask.v1.PromptService/SetResponsePublished) printf '%s\n' "/tokuly.ask.v1.PromptService/SetResponsePublished" ;;
    tokuly.ask.v1.PromptService/ReleaseResponse) printf '%s\n' "/tokuly.ask.v1.PromptService/ReleaseResponse" ;;
    tokuly.ask.v1.PromptService/DeleteResponse) printf '%s\n' "/tokuly.ask.v1.PromptService/DeleteResponse" ;;
    tokuly.ask.v1.QuestionBoxService/GetSettings) printf '%s\n' "/tokuly.ask.v1.QuestionBoxService/GetSettings" ;;
    tokuly.ask.v1.QuestionBoxService/UpdateSettings) printf '%s\n' "/tokuly.ask.v1.QuestionBoxService/UpdateSettings" ;;
    tokuly.ask.v1.QuestionBoxService/GetBox) printf '%s\n' "/tokuly.ask.v1.QuestionBoxService/GetBox" ;;
    tokuly.ask.v1.QuestionBoxService/AskQuestion) printf '%s\n' "/tokuly.ask.v1.QuestionBoxService/AskQuestion" ;;
    tokuly.ask.v1.QuestionBoxService/ListAskedQuestions) printf '%s\n' "/tokuly.ask.v1.QuestionBoxService/ListAskedQuestions" ;;
    tokuly.ask.v1.QuestionBoxService/WithdrawQuestion) printf '%s\n' "/tokuly.ask.v1.QuestionBoxService/WithdrawQuestion" ;;
    tokuly.ask.v1.QuestionBoxService/ListInbox) printf '%s\n' "/tokuly.ask.v1.QuestionBoxService/ListInbox" ;;
    tokuly.ask.v1.QuestionBoxService/GetInboxCounts) printf '%s\n' "/tokuly.ask.v1.QuestionBoxService/GetInboxCounts" ;;
    tokuly.ask.v1.QuestionBoxService/MarkQuestionsRead) printf '%s\n' "/tokuly.ask.v1.QuestionBoxService/MarkQuestionsRead" ;;
    tokuly.ask.v1.QuestionBoxService/MoveQuestion) printf '%s\n' "/tokuly.ask.v1.QuestionBoxService/MoveQuestion" ;;
    tokuly.ask.v1.QuestionBoxService/DeleteQuestion) printf '%s\n' "/tokuly.ask.v1.QuestionBoxService/DeleteQuestion" ;;
    tokuly.ask.v1.QuestionBoxService/AnswerQuestion) printf '%s\n' "/tokuly.ask.v1.QuestionBoxService/AnswerQuestion" ;;
    tokuly.ask.v1.QuestionBoxService/UpdateAnswer) printf '%s\n' "/tokuly.ask.v1.QuestionBoxService/UpdateAnswer" ;;
    tokuly.ask.v1.QuestionBoxService/DeleteAnswer) printf '%s\n' "/tokuly.ask.v1.QuestionBoxService/DeleteAnswer" ;;
    tokuly.ask.v1.QuestionBoxService/ListAnswers) printf '%s\n' "/tokuly.ask.v1.QuestionBoxService/ListAnswers" ;;
    tokuly.ask.v1.QuestionBoxService/GetQuestion) printf '%s\n' "/tokuly.ask.v1.QuestionBoxService/GetQuestion" ;;
    tokuly.ask.v1.QuestionBoxService/BlockSender) printf '%s\n' "/tokuly.ask.v1.QuestionBoxService/BlockSender" ;;
    tokuly.ask.v1.QuestionBoxService/ListSenderBlocks) printf '%s\n' "/tokuly.ask.v1.QuestionBoxService/ListSenderBlocks" ;;
    tokuly.ask.v1.QuestionBoxService/UnblockSender) printf '%s\n' "/tokuly.ask.v1.QuestionBoxService/UnblockSender" ;;
    tokuly.chat.v1.AssistAdminService/GetAssistInstance) printf '%s\n' "/tokuly.chat.v1.AssistAdminService/GetAssistInstance" ;;
    tokuly.chat.v1.AssistAdminService/UpdateAssistProvider) printf '%s\n' "/tokuly.chat.v1.AssistAdminService/UpdateAssistProvider" ;;
    tokuly.chat.v1.AssistAdminService/SetDefaultAssistProvider) printf '%s\n' "/tokuly.chat.v1.AssistAdminService/SetDefaultAssistProvider" ;;
    tokuly.chat.v1.AssistService/RewriteDraft) printf '%s\n' "/tokuly.chat.v1.AssistService/RewriteDraft" ;;
    tokuly.chat.v1.AssistService/SuggestReplies) printf '%s\n' "/tokuly.chat.v1.AssistService/SuggestReplies" ;;
    tokuly.chat.v1.AssistService/TranslateMessage) printf '%s\n' "/tokuly.chat.v1.AssistService/TranslateMessage" ;;
    tokuly.chat.v1.AssistService/GetAssistSettings) printf '%s\n' "/tokuly.chat.v1.AssistService/GetAssistSettings" ;;
    tokuly.chat.v1.AssistService/ChooseAssistProvider) printf '%s\n' "/tokuly.chat.v1.AssistService/ChooseAssistProvider" ;;
    tokuly.chat.v1.AssistService/SetOwnApiKey) printf '%s\n' "/tokuly.chat.v1.AssistService/SetOwnApiKey" ;;
    tokuly.chat.v1.AssistService/RemoveOwnApiKey) printf '%s\n' "/tokuly.chat.v1.AssistService/RemoveOwnApiKey" ;;
    tokuly.chat.v1.AssistService/SetAiMessageConsent) printf '%s\n' "/tokuly.chat.v1.AssistService/SetAiMessageConsent" ;;
    tokuly.chat.v1.AssistService/OpenBotConversation) printf '%s\n' "/tokuly.chat.v1.AssistService/OpenBotConversation" ;;
    tokuly.chat.v1.AssistService/SetBotEnabled) printf '%s\n' "/tokuly.chat.v1.AssistService/SetBotEnabled" ;;
    tokuly.chat.v1.AssistService/SetBotToolAllowed) printf '%s\n' "/tokuly.chat.v1.AssistService/SetBotToolAllowed" ;;
    tokuly.chat.v1.CallService/StartCall) printf '%s\n' "/tokuly.chat.v1.CallService/StartCall" ;;
    tokuly.chat.v1.CallService/JoinCall) printf '%s\n' "/tokuly.chat.v1.CallService/JoinCall" ;;
    tokuly.chat.v1.CallService/DeclineCall) printf '%s\n' "/tokuly.chat.v1.CallService/DeclineCall" ;;
    tokuly.chat.v1.CallService/LeaveCall) printf '%s\n' "/tokuly.chat.v1.CallService/LeaveCall" ;;
    tokuly.chat.v1.CallService/GetCall) printf '%s\n' "/tokuly.chat.v1.CallService/GetCall" ;;
    tokuly.chat.v1.CallService/ListCalls) printf '%s\n' "/tokuly.chat.v1.CallService/ListCalls" ;;
    tokuly.chat.v1.ConversationService/GetCapabilities) printf '%s\n' "/tokuly.chat.v1.ConversationService/GetCapabilities" ;;
    tokuly.chat.v1.ConversationService/OpenDirect) printf '%s\n' "/tokuly.chat.v1.ConversationService/OpenDirect" ;;
    tokuly.chat.v1.ConversationService/CreateGroup) printf '%s\n' "/tokuly.chat.v1.ConversationService/CreateGroup" ;;
    tokuly.chat.v1.ConversationService/GetConversation) printf '%s\n' "/tokuly.chat.v1.ConversationService/GetConversation" ;;
    tokuly.chat.v1.ConversationService/ListConversations) printf '%s\n' "/tokuly.chat.v1.ConversationService/ListConversations" ;;
    tokuly.chat.v1.ConversationService/UpdateGroup) printf '%s\n' "/tokuly.chat.v1.ConversationService/UpdateGroup" ;;
    tokuly.chat.v1.ConversationService/ListMembers) printf '%s\n' "/tokuly.chat.v1.ConversationService/ListMembers" ;;
    tokuly.chat.v1.ConversationService/AddMembers) printf '%s\n' "/tokuly.chat.v1.ConversationService/AddMembers" ;;
    tokuly.chat.v1.ConversationService/RemoveMember) printf '%s\n' "/tokuly.chat.v1.ConversationService/RemoveMember" ;;
    tokuly.chat.v1.ConversationService/SetMemberRole) printf '%s\n' "/tokuly.chat.v1.ConversationService/SetMemberRole" ;;
    tokuly.chat.v1.ConversationService/LeaveConversation) printf '%s\n' "/tokuly.chat.v1.ConversationService/LeaveConversation" ;;
    tokuly.chat.v1.ConversationService/UpdatePreferences) printf '%s\n' "/tokuly.chat.v1.ConversationService/UpdatePreferences" ;;
    tokuly.chat.v1.ConversationService/HideConversation) printf '%s\n' "/tokuly.chat.v1.ConversationService/HideConversation" ;;
    tokuly.chat.v1.ConversationService/RespondToRequest) printf '%s\n' "/tokuly.chat.v1.ConversationService/RespondToRequest" ;;
    tokuly.chat.v1.ConversationService/MarkRead) printf '%s\n' "/tokuly.chat.v1.ConversationService/MarkRead" ;;
    tokuly.chat.v1.ConversationService/GetUnreadCounts) printf '%s\n' "/tokuly.chat.v1.ConversationService/GetUnreadCounts" ;;
    tokuly.chat.v1.MessageService/SendMessage) printf '%s\n' "/tokuly.chat.v1.MessageService/SendMessage" ;;
    tokuly.chat.v1.MessageService/SendHello) printf '%s\n' "/tokuly.chat.v1.MessageService/SendHello" ;;
    tokuly.chat.v1.MessageService/EditMessage) printf '%s\n' "/tokuly.chat.v1.MessageService/EditMessage" ;;
    tokuly.chat.v1.MessageService/DeleteMessage) printf '%s\n' "/tokuly.chat.v1.MessageService/DeleteMessage" ;;
    tokuly.chat.v1.MessageService/GetMessage) printf '%s\n' "/tokuly.chat.v1.MessageService/GetMessage" ;;
    tokuly.chat.v1.MessageService/ListMessages) printf '%s\n' "/tokuly.chat.v1.MessageService/ListMessages" ;;
    tokuly.chat.v1.MessageService/SearchMessages) printf '%s\n' "/tokuly.chat.v1.MessageService/SearchMessages" ;;
    tokuly.chat.v1.MessageService/ForwardMessages) printf '%s\n' "/tokuly.chat.v1.MessageService/ForwardMessages" ;;
    tokuly.chat.v1.MessageService/AddReaction) printf '%s\n' "/tokuly.chat.v1.MessageService/AddReaction" ;;
    tokuly.chat.v1.MessageService/RemoveReaction) printf '%s\n' "/tokuly.chat.v1.MessageService/RemoveReaction" ;;
    tokuly.chat.v1.MessageService/ListReactions) printf '%s\n' "/tokuly.chat.v1.MessageService/ListReactions" ;;
    tokuly.chat.v1.MessageService/PinMessage) printf '%s\n' "/tokuly.chat.v1.MessageService/PinMessage" ;;
    tokuly.chat.v1.MessageService/UnpinMessage) printf '%s\n' "/tokuly.chat.v1.MessageService/UnpinMessage" ;;
    tokuly.chat.v1.MessageService/ListPinnedMessages) printf '%s\n' "/tokuly.chat.v1.MessageService/ListPinnedMessages" ;;
    tokuly.chat.v1.MessageService/ListReadReceipts) printf '%s\n' "/tokuly.chat.v1.MessageService/ListReadReceipts" ;;
    tokuly.chat.v1.MessageService/ListSharedMedia) printf '%s\n' "/tokuly.chat.v1.MessageService/ListSharedMedia" ;;
    tokuly.chat.v1.PovService/RequestPov) printf '%s\n' "/tokuly.chat.v1.PovService/RequestPov" ;;
    tokuly.chat.v1.PovService/AnswerPov) printf '%s\n' "/tokuly.chat.v1.PovService/AnswerPov" ;;
    tokuly.chat.v1.PovService/DeclinePov) printf '%s\n' "/tokuly.chat.v1.PovService/DeclinePov" ;;
    tokuly.chat.v1.PovService/CancelPov) printf '%s\n' "/tokuly.chat.v1.PovService/CancelPov" ;;
    tokuly.chat.v1.PovService/SavePov) printf '%s\n' "/tokuly.chat.v1.PovService/SavePov" ;;
    tokuly.community.v1.CommunityBoardService/CreateChannel) printf '%s\n' "/tokuly.community.v1.CommunityBoardService/CreateChannel" ;;
    tokuly.community.v1.CommunityBoardService/UpdateChannel) printf '%s\n' "/tokuly.community.v1.CommunityBoardService/UpdateChannel" ;;
    tokuly.community.v1.CommunityBoardService/DeleteChannel) printf '%s\n' "/tokuly.community.v1.CommunityBoardService/DeleteChannel" ;;
    tokuly.community.v1.CommunityBoardService/ReorderChannels) printf '%s\n' "/tokuly.community.v1.CommunityBoardService/ReorderChannels" ;;
    tokuly.community.v1.CommunityBoardService/ListChannels) printf '%s\n' "/tokuly.community.v1.CommunityBoardService/ListChannels" ;;
    tokuly.community.v1.CommunityBoardService/CreateThread) printf '%s\n' "/tokuly.community.v1.CommunityBoardService/CreateThread" ;;
    tokuly.community.v1.CommunityBoardService/GetThread) printf '%s\n' "/tokuly.community.v1.CommunityBoardService/GetThread" ;;
    tokuly.community.v1.CommunityBoardService/UpdateThread) printf '%s\n' "/tokuly.community.v1.CommunityBoardService/UpdateThread" ;;
    tokuly.community.v1.CommunityBoardService/DeleteThread) printf '%s\n' "/tokuly.community.v1.CommunityBoardService/DeleteThread" ;;
    tokuly.community.v1.CommunityBoardService/ListThreads) printf '%s\n' "/tokuly.community.v1.CommunityBoardService/ListThreads" ;;
    tokuly.community.v1.CommunityBoardService/ListAnnouncements) printf '%s\n' "/tokuly.community.v1.CommunityBoardService/ListAnnouncements" ;;
    tokuly.community.v1.CommunityBoardService/ListFollowedThreads) printf '%s\n' "/tokuly.community.v1.CommunityBoardService/ListFollowedThreads" ;;
    tokuly.community.v1.CommunityBoardService/PinThread) printf '%s\n' "/tokuly.community.v1.CommunityBoardService/PinThread" ;;
    tokuly.community.v1.CommunityBoardService/LockThread) printf '%s\n' "/tokuly.community.v1.CommunityBoardService/LockThread" ;;
    tokuly.community.v1.CommunityBoardService/SetAnnouncement) printf '%s\n' "/tokuly.community.v1.CommunityBoardService/SetAnnouncement" ;;
    tokuly.community.v1.CommunityBoardService/SetThreadFollow) printf '%s\n' "/tokuly.community.v1.CommunityBoardService/SetThreadFollow" ;;
    tokuly.community.v1.CommunityBoardService/MarkRead) printf '%s\n' "/tokuly.community.v1.CommunityBoardService/MarkRead" ;;
    tokuly.community.v1.CommunityBoardService/VotePoll) printf '%s\n' "/tokuly.community.v1.CommunityBoardService/VotePoll" ;;
    tokuly.community.v1.CommunityBoardService/ClosePoll) printf '%s\n' "/tokuly.community.v1.CommunityBoardService/ClosePoll" ;;
    tokuly.community.v1.CommunityBoardService/CreateReply) printf '%s\n' "/tokuly.community.v1.CommunityBoardService/CreateReply" ;;
    tokuly.community.v1.CommunityBoardService/GetReply) printf '%s\n' "/tokuly.community.v1.CommunityBoardService/GetReply" ;;
    tokuly.community.v1.CommunityBoardService/UpdateReply) printf '%s\n' "/tokuly.community.v1.CommunityBoardService/UpdateReply" ;;
    tokuly.community.v1.CommunityBoardService/DeleteReply) printf '%s\n' "/tokuly.community.v1.CommunityBoardService/DeleteReply" ;;
    tokuly.community.v1.CommunityBoardService/ListReplies) printf '%s\n' "/tokuly.community.v1.CommunityBoardService/ListReplies" ;;
    tokuly.community.v1.CommunityDiscoveryService/ListDirectory) printf '%s\n' "/tokuly.community.v1.CommunityDiscoveryService/ListDirectory" ;;
    tokuly.community.v1.CommunityDiscoveryService/ListTrending) printf '%s\n' "/tokuly.community.v1.CommunityDiscoveryService/ListTrending" ;;
    tokuly.community.v1.CommunityDiscoveryService/ListFriendsCommunities) printf '%s\n' "/tokuly.community.v1.CommunityDiscoveryService/ListFriendsCommunities" ;;
    tokuly.community.v1.CommunityDiscoveryService/ListSchoolCommunities) printf '%s\n' "/tokuly.community.v1.CommunityDiscoveryService/ListSchoolCommunities" ;;
    tokuly.community.v1.CommunityDiscoveryService/ListPopularTags) printf '%s\n' "/tokuly.community.v1.CommunityDiscoveryService/ListPopularTags" ;;
    tokuly.community.v1.CommunityEventService/CreateEvent) printf '%s\n' "/tokuly.community.v1.CommunityEventService/CreateEvent" ;;
    tokuly.community.v1.CommunityEventService/UpdateEvent) printf '%s\n' "/tokuly.community.v1.CommunityEventService/UpdateEvent" ;;
    tokuly.community.v1.CommunityEventService/CancelEvent) printf '%s\n' "/tokuly.community.v1.CommunityEventService/CancelEvent" ;;
    tokuly.community.v1.CommunityEventService/DeleteEvent) printf '%s\n' "/tokuly.community.v1.CommunityEventService/DeleteEvent" ;;
    tokuly.community.v1.CommunityEventService/GetEvent) printf '%s\n' "/tokuly.community.v1.CommunityEventService/GetEvent" ;;
    tokuly.community.v1.CommunityEventService/ListEvents) printf '%s\n' "/tokuly.community.v1.CommunityEventService/ListEvents" ;;
    tokuly.community.v1.CommunityEventService/ListMyEvents) printf '%s\n' "/tokuly.community.v1.CommunityEventService/ListMyEvents" ;;
    tokuly.community.v1.CommunityEventService/Rsvp) printf '%s\n' "/tokuly.community.v1.CommunityEventService/Rsvp" ;;
    tokuly.community.v1.CommunityEventService/ListAttendees) printf '%s\n' "/tokuly.community.v1.CommunityEventService/ListAttendees" ;;
    tokuly.community.v1.CommunityEventService/GetCheckInCode) printf '%s\n' "/tokuly.community.v1.CommunityEventService/GetCheckInCode" ;;
    tokuly.community.v1.CommunityEventService/CheckIn) printf '%s\n' "/tokuly.community.v1.CommunityEventService/CheckIn" ;;
    tokuly.community.v1.CommunityEventService/CheckInAttendee) printf '%s\n' "/tokuly.community.v1.CommunityEventService/CheckInAttendee" ;;
    tokuly.community.v1.CommunityModerationService/RemoveMember) printf '%s\n' "/tokuly.community.v1.CommunityModerationService/RemoveMember" ;;
    tokuly.community.v1.CommunityModerationService/BanMember) printf '%s\n' "/tokuly.community.v1.CommunityModerationService/BanMember" ;;
    tokuly.community.v1.CommunityModerationService/UnbanMember) printf '%s\n' "/tokuly.community.v1.CommunityModerationService/UnbanMember" ;;
    tokuly.community.v1.CommunityModerationService/ListBans) printf '%s\n' "/tokuly.community.v1.CommunityModerationService/ListBans" ;;
    tokuly.community.v1.CommunityModerationService/TimeoutMember) printf '%s\n' "/tokuly.community.v1.CommunityModerationService/TimeoutMember" ;;
    tokuly.community.v1.CommunityModerationService/ClearTimeout) printf '%s\n' "/tokuly.community.v1.CommunityModerationService/ClearTimeout" ;;
    tokuly.community.v1.CommunityModerationService/GetSafetySettings) printf '%s\n' "/tokuly.community.v1.CommunityModerationService/GetSafetySettings" ;;
    tokuly.community.v1.CommunityModerationService/UpdateSafetySettings) printf '%s\n' "/tokuly.community.v1.CommunityModerationService/UpdateSafetySettings" ;;
    tokuly.community.v1.CommunityModerationService/SetSlowMode) printf '%s\n' "/tokuly.community.v1.CommunityModerationService/SetSlowMode" ;;
    tokuly.community.v1.CommunityModerationService/ListReviewQueue) printf '%s\n' "/tokuly.community.v1.CommunityModerationService/ListReviewQueue" ;;
    tokuly.community.v1.CommunityModerationService/ReviewPost) printf '%s\n' "/tokuly.community.v1.CommunityModerationService/ReviewPost" ;;
    tokuly.community.v1.CommunityModerationService/RevealAuthor) printf '%s\n' "/tokuly.community.v1.CommunityModerationService/RevealAuthor" ;;
    tokuly.community.v1.CommunityModerationService/GetContentHistory) printf '%s\n' "/tokuly.community.v1.CommunityModerationService/GetContentHistory" ;;
    tokuly.community.v1.CommunityModerationService/ListModerationLog) printf '%s\n' "/tokuly.community.v1.CommunityModerationService/ListModerationLog" ;;
    tokuly.community.v1.CommunityService/CreateCommunity) printf '%s\n' "/tokuly.community.v1.CommunityService/CreateCommunity" ;;
    tokuly.community.v1.CommunityService/GetCommunity) printf '%s\n' "/tokuly.community.v1.CommunityService/GetCommunity" ;;
    tokuly.community.v1.CommunityService/UpdateCommunity) printf '%s\n' "/tokuly.community.v1.CommunityService/UpdateCommunity" ;;
    tokuly.community.v1.CommunityService/DeleteCommunity) printf '%s\n' "/tokuly.community.v1.CommunityService/DeleteCommunity" ;;
    tokuly.community.v1.CommunityService/CheckHandle) printf '%s\n' "/tokuly.community.v1.CommunityService/CheckHandle" ;;
    tokuly.community.v1.CommunityService/TransferOwnership) printf '%s\n' "/tokuly.community.v1.CommunityService/TransferOwnership" ;;
    tokuly.community.v1.CommunityService/ListMyCommunities) printf '%s\n' "/tokuly.community.v1.CommunityService/ListMyCommunities" ;;
    tokuly.community.v1.CommunityService/ListUserCommunities) printf '%s\n' "/tokuly.community.v1.CommunityService/ListUserCommunities" ;;
    tokuly.community.v1.CommunityService/JoinCommunity) printf '%s\n' "/tokuly.community.v1.CommunityService/JoinCommunity" ;;
    tokuly.community.v1.CommunityService/PreviewInvite) printf '%s\n' "/tokuly.community.v1.CommunityService/PreviewInvite" ;;
    tokuly.community.v1.CommunityService/LeaveCommunity) printf '%s\n' "/tokuly.community.v1.CommunityService/LeaveCommunity" ;;
    tokuly.community.v1.CommunityService/CancelJoinRequest) printf '%s\n' "/tokuly.community.v1.CommunityService/CancelJoinRequest" ;;
    tokuly.community.v1.CommunityService/ListJoinRequests) printf '%s\n' "/tokuly.community.v1.CommunityService/ListJoinRequests" ;;
    tokuly.community.v1.CommunityService/RespondJoinRequest) printf '%s\n' "/tokuly.community.v1.CommunityService/RespondJoinRequest" ;;
    tokuly.community.v1.CommunityService/ListMembers) printf '%s\n' "/tokuly.community.v1.CommunityService/ListMembers" ;;
    tokuly.community.v1.CommunityService/GetMember) printf '%s\n' "/tokuly.community.v1.CommunityService/GetMember" ;;
    tokuly.community.v1.CommunityService/SetMemberRole) printf '%s\n' "/tokuly.community.v1.CommunityService/SetMemberRole" ;;
    tokuly.community.v1.CommunityService/UpdateMembership) printf '%s\n' "/tokuly.community.v1.CommunityService/UpdateMembership" ;;
    tokuly.community.v1.CommunityService/CreateInvite) printf '%s\n' "/tokuly.community.v1.CommunityService/CreateInvite" ;;
    tokuly.community.v1.CommunityService/ListInvites) printf '%s\n' "/tokuly.community.v1.CommunityService/ListInvites" ;;
    tokuly.community.v1.CommunityService/RevokeInvite) printf '%s\n' "/tokuly.community.v1.CommunityService/RevokeInvite" ;;
    tokuly.dev.v1.AppService/CreateApp) printf '%s\n' "/tokuly.dev.v1.AppService/CreateApp" ;;
    tokuly.dev.v1.AppService/UpdateApp) printf '%s\n' "/tokuly.dev.v1.AppService/UpdateApp" ;;
    tokuly.dev.v1.AppService/GetApp) printf '%s\n' "/tokuly.dev.v1.AppService/GetApp" ;;
    tokuly.dev.v1.AppService/ListApps) printf '%s\n' "/tokuly.dev.v1.AppService/ListApps" ;;
    tokuly.dev.v1.AppService/DeleteApp) printf '%s\n' "/tokuly.dev.v1.AppService/DeleteApp" ;;
    tokuly.dev.v1.AppService/RotateClientSecret) printf '%s\n' "/tokuly.dev.v1.AppService/RotateClientSecret" ;;
    tokuly.dev.v1.AppService/ListAppUsers) printf '%s\n' "/tokuly.dev.v1.AppService/ListAppUsers" ;;
    tokuly.dev.v1.AuthorizationService/GetPublicApp) printf '%s\n' "/tokuly.dev.v1.AuthorizationService/GetPublicApp" ;;
    tokuly.dev.v1.AuthorizationService/GetConsent) printf '%s\n' "/tokuly.dev.v1.AuthorizationService/GetConsent" ;;
    tokuly.dev.v1.AuthorizationService/ApproveAuthorization) printf '%s\n' "/tokuly.dev.v1.AuthorizationService/ApproveAuthorization" ;;
    tokuly.dev.v1.AuthorizationService/DenyAuthorization) printf '%s\n' "/tokuly.dev.v1.AuthorizationService/DenyAuthorization" ;;
    tokuly.dev.v1.AuthorizationService/GetDeviceConsent) printf '%s\n' "/tokuly.dev.v1.AuthorizationService/GetDeviceConsent" ;;
    tokuly.dev.v1.AuthorizationService/ApproveDevice) printf '%s\n' "/tokuly.dev.v1.AuthorizationService/ApproveDevice" ;;
    tokuly.dev.v1.AuthorizationService/DenyDevice) printf '%s\n' "/tokuly.dev.v1.AuthorizationService/DenyDevice" ;;
    tokuly.dev.v1.AuthorizationService/ListAuthorizedApps) printf '%s\n' "/tokuly.dev.v1.AuthorizationService/ListAuthorizedApps" ;;
    tokuly.dev.v1.AuthorizationService/RevokeAuthorizedApp) printf '%s\n' "/tokuly.dev.v1.AuthorizationService/RevokeAuthorizedApp" ;;
    tokuly.dev.v1.BotService/CreateBot) printf '%s\n' "/tokuly.dev.v1.BotService/CreateBot" ;;
    tokuly.dev.v1.BotService/GetBot) printf '%s\n' "/tokuly.dev.v1.BotService/GetBot" ;;
    tokuly.dev.v1.BotService/ListBots) printf '%s\n' "/tokuly.dev.v1.BotService/ListBots" ;;
    tokuly.dev.v1.BotService/UpdateBot) printf '%s\n' "/tokuly.dev.v1.BotService/UpdateBot" ;;
    tokuly.dev.v1.BotService/SetBotDisabled) printf '%s\n' "/tokuly.dev.v1.BotService/SetBotDisabled" ;;
    tokuly.dev.v1.BotService/DeleteBot) printf '%s\n' "/tokuly.dev.v1.BotService/DeleteBot" ;;
    tokuly.dev.v1.BotService/CreateBotToken) printf '%s\n' "/tokuly.dev.v1.BotService/CreateBotToken" ;;
    tokuly.dev.v1.BotService/ListBotTokens) printf '%s\n' "/tokuly.dev.v1.BotService/ListBotTokens" ;;
    tokuly.dev.v1.BotService/RevokeBotToken) printf '%s\n' "/tokuly.dev.v1.BotService/RevokeBotToken" ;;
    tokuly.dev.v1.BotService/OfferBotTransfer) printf '%s\n' "/tokuly.dev.v1.BotService/OfferBotTransfer" ;;
    tokuly.dev.v1.BotService/ListBotTransfers) printf '%s\n' "/tokuly.dev.v1.BotService/ListBotTransfers" ;;
    tokuly.dev.v1.BotService/AcceptBotTransfer) printf '%s\n' "/tokuly.dev.v1.BotService/AcceptBotTransfer" ;;
    tokuly.dev.v1.BotService/CancelBotTransfer) printf '%s\n' "/tokuly.dev.v1.BotService/CancelBotTransfer" ;;
    tokuly.dev.v1.MiniAppReviewService/ListMiniAppReviews) printf '%s\n' "/tokuly.dev.v1.MiniAppReviewService/ListMiniAppReviews" ;;
    tokuly.dev.v1.MiniAppReviewService/ReviewMiniApp) printf '%s\n' "/tokuly.dev.v1.MiniAppReviewService/ReviewMiniApp" ;;
    tokuly.dev.v1.MiniAppService/ListMiniAppScopes) printf '%s\n' "/tokuly.dev.v1.MiniAppService/ListMiniAppScopes" ;;
    tokuly.dev.v1.MiniAppService/GetMiniAppReview) printf '%s\n' "/tokuly.dev.v1.MiniAppService/GetMiniAppReview" ;;
    tokuly.dev.v1.MiniAppService/SetMiniAppManifest) printf '%s\n' "/tokuly.dev.v1.MiniAppService/SetMiniAppManifest" ;;
    tokuly.dev.v1.MiniAppService/SubmitMiniApp) printf '%s\n' "/tokuly.dev.v1.MiniAppService/SubmitMiniApp" ;;
    tokuly.dev.v1.MiniAppService/DeleteMiniApp) printf '%s\n' "/tokuly.dev.v1.MiniAppService/DeleteMiniApp" ;;
    tokuly.dev.v1.MiniAppService/GetMiniApp) printf '%s\n' "/tokuly.dev.v1.MiniAppService/GetMiniApp" ;;
    tokuly.dev.v1.MiniAppService/ListMiniApps) printf '%s\n' "/tokuly.dev.v1.MiniAppService/ListMiniApps" ;;
    tokuly.dev.v1.MiniAppService/GrantMiniApp) printf '%s\n' "/tokuly.dev.v1.MiniAppService/GrantMiniApp" ;;
    tokuly.dev.v1.MiniAppService/RevokeMiniAppGrant) printf '%s\n' "/tokuly.dev.v1.MiniAppService/RevokeMiniAppGrant" ;;
    tokuly.dev.v1.MiniAppService/GetMiniAppPeople) printf '%s\n' "/tokuly.dev.v1.MiniAppService/GetMiniAppPeople" ;;
    tokuly.dev.v1.MiniAppService/CheckMiniAppFriends) printf '%s\n' "/tokuly.dev.v1.MiniAppService/CheckMiniAppFriends" ;;
    tokuly.dev.v1.MiniAppService/StartMiniAppSignIn) printf '%s\n' "/tokuly.dev.v1.MiniAppService/StartMiniAppSignIn" ;;
    tokuly.dev.v1.ReferenceService/ListServices) printf '%s\n' "/tokuly.dev.v1.ReferenceService/ListServices" ;;
    tokuly.dev.v1.ReferenceService/GetMethod) printf '%s\n' "/tokuly.dev.v1.ReferenceService/GetMethod" ;;
    tokuly.dev.v1.TokenService/ListScopes) printf '%s\n' "/tokuly.dev.v1.TokenService/ListScopes" ;;
    tokuly.dev.v1.TokenService/CreateToken) printf '%s\n' "/tokuly.dev.v1.TokenService/CreateToken" ;;
    tokuly.dev.v1.TokenService/ListTokens) printf '%s\n' "/tokuly.dev.v1.TokenService/ListTokens" ;;
    tokuly.dev.v1.TokenService/RevokeToken) printf '%s\n' "/tokuly.dev.v1.TokenService/RevokeToken" ;;
    tokuly.dev.v1.TokenService/GetCurrentToken) printf '%s\n' "/tokuly.dev.v1.TokenService/GetCurrentToken" ;;
    tokuly.dev.v1.UsageService/GetUsage) printf '%s\n' "/tokuly.dev.v1.UsageService/GetUsage" ;;
    tokuly.dev.v1.WebhookService/ListEventTypes) printf '%s\n' "/tokuly.dev.v1.WebhookService/ListEventTypes" ;;
    tokuly.dev.v1.WebhookService/CreateWebhook) printf '%s\n' "/tokuly.dev.v1.WebhookService/CreateWebhook" ;;
    tokuly.dev.v1.WebhookService/UpdateWebhook) printf '%s\n' "/tokuly.dev.v1.WebhookService/UpdateWebhook" ;;
    tokuly.dev.v1.WebhookService/GetWebhook) printf '%s\n' "/tokuly.dev.v1.WebhookService/GetWebhook" ;;
    tokuly.dev.v1.WebhookService/ListWebhooks) printf '%s\n' "/tokuly.dev.v1.WebhookService/ListWebhooks" ;;
    tokuly.dev.v1.WebhookService/DeleteWebhook) printf '%s\n' "/tokuly.dev.v1.WebhookService/DeleteWebhook" ;;
    tokuly.dev.v1.WebhookService/RotateWebhookSecret) printf '%s\n' "/tokuly.dev.v1.WebhookService/RotateWebhookSecret" ;;
    tokuly.dev.v1.WebhookService/PingWebhook) printf '%s\n' "/tokuly.dev.v1.WebhookService/PingWebhook" ;;
    tokuly.dev.v1.WebhookService/ListDeliveries) printf '%s\n' "/tokuly.dev.v1.WebhookService/ListDeliveries" ;;
    tokuly.dev.v1.WebhookService/GetDelivery) printf '%s\n' "/tokuly.dev.v1.WebhookService/GetDelivery" ;;
    tokuly.dev.v1.WebhookService/ReplayDelivery) printf '%s\n' "/tokuly.dev.v1.WebhookService/ReplayDelivery" ;;
    tokuly.emoji.v1.EmojiAdminService/ListReviewQueue) printf '%s\n' "/tokuly.emoji.v1.EmojiAdminService/ListReviewQueue" ;;
    tokuly.emoji.v1.EmojiAdminService/ApproveEmoji) printf '%s\n' "/tokuly.emoji.v1.EmojiAdminService/ApproveEmoji" ;;
    tokuly.emoji.v1.EmojiAdminService/RejectEmoji) printf '%s\n' "/tokuly.emoji.v1.EmojiAdminService/RejectEmoji" ;;
    tokuly.emoji.v1.EmojiAdminService/ListEmoji) printf '%s\n' "/tokuly.emoji.v1.EmojiAdminService/ListEmoji" ;;
    tokuly.emoji.v1.EmojiAdminService/AddEmoji) printf '%s\n' "/tokuly.emoji.v1.EmojiAdminService/AddEmoji" ;;
    tokuly.emoji.v1.EmojiAdminService/UpdateEmoji) printf '%s\n' "/tokuly.emoji.v1.EmojiAdminService/UpdateEmoji" ;;
    tokuly.emoji.v1.EmojiAdminService/DisableEmoji) printf '%s\n' "/tokuly.emoji.v1.EmojiAdminService/DisableEmoji" ;;
    tokuly.emoji.v1.EmojiAdminService/EnableEmoji) printf '%s\n' "/tokuly.emoji.v1.EmojiAdminService/EnableEmoji" ;;
    tokuly.emoji.v1.EmojiAdminService/DeleteEmoji) printf '%s\n' "/tokuly.emoji.v1.EmojiAdminService/DeleteEmoji" ;;
    tokuly.emoji.v1.EmojiAdminService/BulkUpdateEmoji) printf '%s\n' "/tokuly.emoji.v1.EmojiAdminService/BulkUpdateEmoji" ;;
    tokuly.emoji.v1.EmojiAdminService/BulkDeleteEmoji) printf '%s\n' "/tokuly.emoji.v1.EmojiAdminService/BulkDeleteEmoji" ;;
    tokuly.emoji.v1.EmojiAdminService/SetSubmitterTrusted) printf '%s\n' "/tokuly.emoji.v1.EmojiAdminService/SetSubmitterTrusted" ;;
    tokuly.emoji.v1.EmojiAdminService/ListTrustedSubmitters) printf '%s\n' "/tokuly.emoji.v1.EmojiAdminService/ListTrustedSubmitters" ;;
    tokuly.emoji.v1.EmojiAdminService/CreateCategory) printf '%s\n' "/tokuly.emoji.v1.EmojiAdminService/CreateCategory" ;;
    tokuly.emoji.v1.EmojiAdminService/RenameCategory) printf '%s\n' "/tokuly.emoji.v1.EmojiAdminService/RenameCategory" ;;
    tokuly.emoji.v1.EmojiAdminService/ReorderCategories) printf '%s\n' "/tokuly.emoji.v1.EmojiAdminService/ReorderCategories" ;;
    tokuly.emoji.v1.EmojiAdminService/DeleteCategory) printf '%s\n' "/tokuly.emoji.v1.EmojiAdminService/DeleteCategory" ;;
    tokuly.emoji.v1.EmojiAdminService/StartImport) printf '%s\n' "/tokuly.emoji.v1.EmojiAdminService/StartImport" ;;
    tokuly.emoji.v1.EmojiAdminService/GetImport) printf '%s\n' "/tokuly.emoji.v1.EmojiAdminService/GetImport" ;;
    tokuly.emoji.v1.EmojiAdminService/ListImports) printf '%s\n' "/tokuly.emoji.v1.EmojiAdminService/ListImports" ;;
    tokuly.emoji.v1.EmojiAdminService/StartExport) printf '%s\n' "/tokuly.emoji.v1.EmojiAdminService/StartExport" ;;
    tokuly.emoji.v1.EmojiAdminService/GetExport) printf '%s\n' "/tokuly.emoji.v1.EmojiAdminService/GetExport" ;;
    tokuly.emoji.v1.EmojiAdminService/ListExports) printf '%s\n' "/tokuly.emoji.v1.EmojiAdminService/ListExports" ;;
    tokuly.emoji.v1.EmojiService/GetCatalog) printf '%s\n' "/tokuly.emoji.v1.EmojiService/GetCatalog" ;;
    tokuly.emoji.v1.EmojiService/GetCatalogChanges) printf '%s\n' "/tokuly.emoji.v1.EmojiService/GetCatalogChanges" ;;
    tokuly.emoji.v1.EmojiService/SearchEmoji) printf '%s\n' "/tokuly.emoji.v1.EmojiService/SearchEmoji" ;;
    tokuly.emoji.v1.EmojiService/ListPopularEmoji) printf '%s\n' "/tokuly.emoji.v1.EmojiService/ListPopularEmoji" ;;
    tokuly.emoji.v1.EmojiService/ListNewestEmoji) printf '%s\n' "/tokuly.emoji.v1.EmojiService/ListNewestEmoji" ;;
    tokuly.emoji.v1.EmojiService/GetEmoji) printf '%s\n' "/tokuly.emoji.v1.EmojiService/GetEmoji" ;;
    tokuly.emoji.v1.EmojiService/ListCategories) printf '%s\n' "/tokuly.emoji.v1.EmojiService/ListCategories" ;;
    tokuly.emoji.v1.EmojiService/ListAuthorEmoji) printf '%s\n' "/tokuly.emoji.v1.EmojiService/ListAuthorEmoji" ;;
    tokuly.emoji.v1.EmojiService/GetDeck) printf '%s\n' "/tokuly.emoji.v1.EmojiService/GetDeck" ;;
    tokuly.emoji.v1.EmojiService/SetDeck) printf '%s\n' "/tokuly.emoji.v1.EmojiService/SetDeck" ;;
    tokuly.emoji.v1.EmojiService/ResetDeck) printf '%s\n' "/tokuly.emoji.v1.EmojiService/ResetDeck" ;;
    tokuly.emoji.v1.EmojiService/RecordUse) printf '%s\n' "/tokuly.emoji.v1.EmojiService/RecordUse" ;;
    tokuly.emoji.v1.EmojiService/ListRecentEmoji) printf '%s\n' "/tokuly.emoji.v1.EmojiService/ListRecentEmoji" ;;
    tokuly.emoji.v1.EmojiService/ClearRecentEmoji) printf '%s\n' "/tokuly.emoji.v1.EmojiService/ClearRecentEmoji" ;;
    tokuly.emoji.v1.EmojiSubmissionService/GetSubmitterProfile) printf '%s\n' "/tokuly.emoji.v1.EmojiSubmissionService/GetSubmitterProfile" ;;
    tokuly.emoji.v1.EmojiSubmissionService/CheckName) printf '%s\n' "/tokuly.emoji.v1.EmojiSubmissionService/CheckName" ;;
    tokuly.emoji.v1.EmojiSubmissionService/SubmitEmoji) printf '%s\n' "/tokuly.emoji.v1.EmojiSubmissionService/SubmitEmoji" ;;
    tokuly.emoji.v1.EmojiSubmissionService/UpdateSubmission) printf '%s\n' "/tokuly.emoji.v1.EmojiSubmissionService/UpdateSubmission" ;;
    tokuly.emoji.v1.EmojiSubmissionService/WithdrawSubmission) printf '%s\n' "/tokuly.emoji.v1.EmojiSubmissionService/WithdrawSubmission" ;;
    tokuly.emoji.v1.EmojiSubmissionService/ListMySubmissions) printf '%s\n' "/tokuly.emoji.v1.EmojiSubmissionService/ListMySubmissions" ;;
    tokuly.engagement.v1.BookmarkService/AddBookmark) printf '%s\n' "/tokuly.engagement.v1.BookmarkService/AddBookmark" ;;
    tokuly.engagement.v1.BookmarkService/RemoveBookmark) printf '%s\n' "/tokuly.engagement.v1.BookmarkService/RemoveBookmark" ;;
    tokuly.engagement.v1.BookmarkService/ListBookmarks) printf '%s\n' "/tokuly.engagement.v1.BookmarkService/ListBookmarks" ;;
    tokuly.engagement.v1.BookmarkService/ListCollections) printf '%s\n' "/tokuly.engagement.v1.BookmarkService/ListCollections" ;;
    tokuly.engagement.v1.BookmarkService/CreateCollection) printf '%s\n' "/tokuly.engagement.v1.BookmarkService/CreateCollection" ;;
    tokuly.engagement.v1.BookmarkService/UpdateCollection) printf '%s\n' "/tokuly.engagement.v1.BookmarkService/UpdateCollection" ;;
    tokuly.engagement.v1.BookmarkService/DeleteCollection) printf '%s\n' "/tokuly.engagement.v1.BookmarkService/DeleteCollection" ;;
    tokuly.engagement.v1.CommentModerationService/ListReceivedComments) printf '%s\n' "/tokuly.engagement.v1.CommentModerationService/ListReceivedComments" ;;
    tokuly.engagement.v1.CommentModerationService/ApproveComment) printf '%s\n' "/tokuly.engagement.v1.CommentModerationService/ApproveComment" ;;
    tokuly.engagement.v1.CommentModerationService/HideComment) printf '%s\n' "/tokuly.engagement.v1.CommentModerationService/HideComment" ;;
    tokuly.engagement.v1.CommentModerationService/GetModerationSettings) printf '%s\n' "/tokuly.engagement.v1.CommentModerationService/GetModerationSettings" ;;
    tokuly.engagement.v1.CommentModerationService/UpdateModerationSettings) printf '%s\n' "/tokuly.engagement.v1.CommentModerationService/UpdateModerationSettings" ;;
    tokuly.engagement.v1.CommentModerationService/BlockCommenter) printf '%s\n' "/tokuly.engagement.v1.CommentModerationService/BlockCommenter" ;;
    tokuly.engagement.v1.CommentModerationService/UnblockCommenter) printf '%s\n' "/tokuly.engagement.v1.CommentModerationService/UnblockCommenter" ;;
    tokuly.engagement.v1.CommentModerationService/ListBlockedCommenters) printf '%s\n' "/tokuly.engagement.v1.CommentModerationService/ListBlockedCommenters" ;;
    tokuly.engagement.v1.CommentService/ListComments) printf '%s\n' "/tokuly.engagement.v1.CommentService/ListComments" ;;
    tokuly.engagement.v1.CommentService/ListReplies) printf '%s\n' "/tokuly.engagement.v1.CommentService/ListReplies" ;;
    tokuly.engagement.v1.CommentService/GetComment) printf '%s\n' "/tokuly.engagement.v1.CommentService/GetComment" ;;
    tokuly.engagement.v1.CommentService/CreateComment) printf '%s\n' "/tokuly.engagement.v1.CommentService/CreateComment" ;;
    tokuly.engagement.v1.CommentService/UpdateComment) printf '%s\n' "/tokuly.engagement.v1.CommentService/UpdateComment" ;;
    tokuly.engagement.v1.CommentService/DeleteComment) printf '%s\n' "/tokuly.engagement.v1.CommentService/DeleteComment" ;;
    tokuly.engagement.v1.CommentService/PinComment) printf '%s\n' "/tokuly.engagement.v1.CommentService/PinComment" ;;
    tokuly.engagement.v1.CommentService/UnpinComment) printf '%s\n' "/tokuly.engagement.v1.CommentService/UnpinComment" ;;
    tokuly.engagement.v1.CommentService/SetCommentHeart) printf '%s\n' "/tokuly.engagement.v1.CommentService/SetCommentHeart" ;;
    tokuly.engagement.v1.CommentService/ListMyComments) printf '%s\n' "/tokuly.engagement.v1.CommentService/ListMyComments" ;;
    tokuly.engagement.v1.EngagementService/GetEngagement) printf '%s\n' "/tokuly.engagement.v1.EngagementService/GetEngagement" ;;
    tokuly.engagement.v1.EngagementService/BatchGetEngagement) printf '%s\n' "/tokuly.engagement.v1.EngagementService/BatchGetEngagement" ;;
    tokuly.engagement.v1.EngagementService/RecordShare) printf '%s\n' "/tokuly.engagement.v1.EngagementService/RecordShare" ;;
    tokuly.engagement.v1.EngagementService/GetShareStats) printf '%s\n' "/tokuly.engagement.v1.EngagementService/GetShareStats" ;;
    tokuly.engagement.v1.ReactionService/SetReaction) printf '%s\n' "/tokuly.engagement.v1.ReactionService/SetReaction" ;;
    tokuly.engagement.v1.ReactionService/RemoveReaction) printf '%s\n' "/tokuly.engagement.v1.ReactionService/RemoveReaction" ;;
    tokuly.engagement.v1.ReactionService/ListReactions) printf '%s\n' "/tokuly.engagement.v1.ReactionService/ListReactions" ;;
    tokuly.engagement.v1.ReactionService/ListMyReactions) printf '%s\n' "/tokuly.engagement.v1.ReactionService/ListMyReactions" ;;
    tokuly.engagement.v1.ReactionService/GetReactionSettings) printf '%s\n' "/tokuly.engagement.v1.ReactionService/GetReactionSettings" ;;
    tokuly.engagement.v1.ReactionService/UpdateReactionSettings) printf '%s\n' "/tokuly.engagement.v1.ReactionService/UpdateReactionSettings" ;;
    tokuly.engagement.v1.ReportService/CreateReport) printf '%s\n' "/tokuly.engagement.v1.ReportService/CreateReport" ;;
    tokuly.engagement.v1.ReportService/ListMyReports) printf '%s\n' "/tokuly.engagement.v1.ReportService/ListMyReports" ;;
    tokuly.federation.v1.FederationAdminService/ListInstances) printf '%s\n' "/tokuly.federation.v1.FederationAdminService/ListInstances" ;;
    tokuly.federation.v1.FederationAdminService/SetInstancePolicy) printf '%s\n' "/tokuly.federation.v1.FederationAdminService/SetInstancePolicy" ;;
    tokuly.federation.v1.FederationAdminService/ListInstanceActions) printf '%s\n' "/tokuly.federation.v1.FederationAdminService/ListInstanceActions" ;;
    tokuly.federation.v1.FederationService/GetFederationSettings) printf '%s\n' "/tokuly.federation.v1.FederationService/GetFederationSettings" ;;
    tokuly.federation.v1.FederationService/UpdateFederationSettings) printf '%s\n' "/tokuly.federation.v1.FederationService/UpdateFederationSettings" ;;
    tokuly.federation.v1.FederationService/RotateFederationKey) printf '%s\n' "/tokuly.federation.v1.FederationService/RotateFederationKey" ;;
    tokuly.federation.v1.FederationService/ListRemoteFollowers) printf '%s\n' "/tokuly.federation.v1.FederationService/ListRemoteFollowers" ;;
    tokuly.federation.v1.FederationService/RemoveRemoteFollower) printf '%s\n' "/tokuly.federation.v1.FederationService/RemoveRemoteFollower" ;;
    tokuly.federation.v1.FederationService/LookUpRemoteAccount) printf '%s\n' "/tokuly.federation.v1.FederationService/LookUpRemoteAccount" ;;
    tokuly.federation.v1.FederationService/FollowRemoteAccount) printf '%s\n' "/tokuly.federation.v1.FederationService/FollowRemoteAccount" ;;
    tokuly.federation.v1.FederationService/UnfollowRemoteAccount) printf '%s\n' "/tokuly.federation.v1.FederationService/UnfollowRemoteAccount" ;;
    tokuly.federation.v1.FederationService/ListRemoteFollowing) printf '%s\n' "/tokuly.federation.v1.FederationService/ListRemoteFollowing" ;;
    tokuly.federation.v1.FederationService/BlockRemoteAccount) printf '%s\n' "/tokuly.federation.v1.FederationService/BlockRemoteAccount" ;;
    tokuly.federation.v1.FederationService/UnblockRemoteAccount) printf '%s\n' "/tokuly.federation.v1.FederationService/UnblockRemoteAccount" ;;
    tokuly.federation.v1.FederationService/HideRemoteServer) printf '%s\n' "/tokuly.federation.v1.FederationService/HideRemoteServer" ;;
    tokuly.federation.v1.FederationService/UnhideRemoteServer) printf '%s\n' "/tokuly.federation.v1.FederationService/UnhideRemoteServer" ;;
    tokuly.federation.v1.FederationService/ListHiddenRemoteServers) printf '%s\n' "/tokuly.federation.v1.FederationService/ListHiddenRemoteServers" ;;
    tokuly.feed.v1.ActivityService/ListMyActivity) printf '%s\n' "/tokuly.feed.v1.ActivityService/ListMyActivity" ;;
    tokuly.feed.v1.ActivityService/DeleteActivity) printf '%s\n' "/tokuly.feed.v1.ActivityService/DeleteActivity" ;;
    tokuly.feed.v1.ActivityService/ClearActivity) printf '%s\n' "/tokuly.feed.v1.ActivityService/ClearActivity" ;;
    tokuly.feed.v1.ActivityService/ListUserActivity) printf '%s\n' "/tokuly.feed.v1.ActivityService/ListUserActivity" ;;
    tokuly.feed.v1.ActivityService/ListFriendsActivity) printf '%s\n' "/tokuly.feed.v1.ActivityService/ListFriendsActivity" ;;
    tokuly.feed.v1.ActivityService/GetActivityPreferences) printf '%s\n' "/tokuly.feed.v1.ActivityService/GetActivityPreferences" ;;
    tokuly.feed.v1.ActivityService/SetActivityKindVisibility) printf '%s\n' "/tokuly.feed.v1.ActivityService/SetActivityKindVisibility" ;;
    tokuly.feed.v1.HomeFeedService/ListHomeFeed) printf '%s\n' "/tokuly.feed.v1.HomeFeedService/ListHomeFeed" ;;
    tokuly.feed.v1.MapStoryService/ListMapStories) printf '%s\n' "/tokuly.feed.v1.MapStoryService/ListMapStories" ;;
    tokuly.feed.v1.MapStoryService/GetMapStoryTray) printf '%s\n' "/tokuly.feed.v1.MapStoryService/GetMapStoryTray" ;;
    tokuly.feed.v1.MapStoryService/MarkMapStorySeen) printf '%s\n' "/tokuly.feed.v1.MapStoryService/MarkMapStorySeen" ;;
    tokuly.feed.v1.NewsAdminService/ListManagedNewsSources) printf '%s\n' "/tokuly.feed.v1.NewsAdminService/ListManagedNewsSources" ;;
    tokuly.feed.v1.NewsAdminService/CreateNewsSource) printf '%s\n' "/tokuly.feed.v1.NewsAdminService/CreateNewsSource" ;;
    tokuly.feed.v1.NewsAdminService/UpdateNewsSource) printf '%s\n' "/tokuly.feed.v1.NewsAdminService/UpdateNewsSource" ;;
    tokuly.feed.v1.NewsAdminService/DeleteNewsSource) printf '%s\n' "/tokuly.feed.v1.NewsAdminService/DeleteNewsSource" ;;
    tokuly.feed.v1.NewsAdminService/RefreshNewsSources) printf '%s\n' "/tokuly.feed.v1.NewsAdminService/RefreshNewsSources" ;;
    tokuly.feed.v1.NewsAdminService/RemoveNewsArticle) printf '%s\n' "/tokuly.feed.v1.NewsAdminService/RemoveNewsArticle" ;;
    tokuly.feed.v1.NewsService/ListNews) printf '%s\n' "/tokuly.feed.v1.NewsService/ListNews" ;;
    tokuly.feed.v1.NewsService/GetNewsArticle) printf '%s\n' "/tokuly.feed.v1.NewsService/GetNewsArticle" ;;
    tokuly.feed.v1.NewsService/RecordNewsClick) printf '%s\n' "/tokuly.feed.v1.NewsService/RecordNewsClick" ;;
    tokuly.feed.v1.NewsService/SendNewsFeedback) printf '%s\n' "/tokuly.feed.v1.NewsService/SendNewsFeedback" ;;
    tokuly.feed.v1.NewsService/ListNewsTags) printf '%s\n' "/tokuly.feed.v1.NewsService/ListNewsTags" ;;
    tokuly.feed.v1.NewsService/ResetNewsInterests) printf '%s\n' "/tokuly.feed.v1.NewsService/ResetNewsInterests" ;;
    tokuly.feed.v1.NewsService/ListNewsSources) printf '%s\n' "/tokuly.feed.v1.NewsService/ListNewsSources" ;;
    tokuly.feed.v1.NewsService/GetNewsTrainingConsent) printf '%s\n' "/tokuly.feed.v1.NewsService/GetNewsTrainingConsent" ;;
    tokuly.feed.v1.NewsService/SetNewsTrainingConsent) printf '%s\n' "/tokuly.feed.v1.NewsService/SetNewsTrainingConsent" ;;
    tokuly.feed.v1.RecapService/GetRecap) printf '%s\n' "/tokuly.feed.v1.RecapService/GetRecap" ;;
    tokuly.geo.v1.FootprintService/GetCells) printf '%s\n' "/tokuly.geo.v1.FootprintService/GetCells" ;;
    tokuly.geo.v1.FootprintService/GetStats) printf '%s\n' "/tokuly.geo.v1.FootprintService/GetStats" ;;
    tokuly.geo.v1.FootprintService/GetLeaderboard) printf '%s\n' "/tokuly.geo.v1.FootprintService/GetLeaderboard" ;;
    tokuly.geo.v1.FootprintService/GetRecap) printf '%s\n' "/tokuly.geo.v1.FootprintService/GetRecap" ;;
    tokuly.geo.v1.HistoryService/ListVisits) printf '%s\n' "/tokuly.geo.v1.HistoryService/ListVisits" ;;
    tokuly.geo.v1.HistoryService/ListActiveDays) printf '%s\n' "/tokuly.geo.v1.HistoryService/ListActiveDays" ;;
    tokuly.geo.v1.HistoryService/GetDay) printf '%s\n' "/tokuly.geo.v1.HistoryService/GetDay" ;;
    tokuly.geo.v1.HistoryService/GetRoute) printf '%s\n' "/tokuly.geo.v1.HistoryService/GetRoute" ;;
    tokuly.geo.v1.HistoryService/SetDayMemo) printf '%s\n' "/tokuly.geo.v1.HistoryService/SetDayMemo" ;;
    tokuly.geo.v1.HistoryService/ListNights) printf '%s\n' "/tokuly.geo.v1.HistoryService/ListNights" ;;
    tokuly.geo.v1.HistoryService/GetStats) printf '%s\n' "/tokuly.geo.v1.HistoryService/GetStats" ;;
    tokuly.geo.v1.HistoryService/DeleteHistory) printf '%s\n' "/tokuly.geo.v1.HistoryService/DeleteHistory" ;;
    tokuly.geo.v1.ImportService/StartImport) printf '%s\n' "/tokuly.geo.v1.ImportService/StartImport" ;;
    tokuly.geo.v1.ImportService/GetImport) printf '%s\n' "/tokuly.geo.v1.ImportService/GetImport" ;;
    tokuly.geo.v1.ImportService/ListImports) printf '%s\n' "/tokuly.geo.v1.ImportService/ListImports" ;;
    tokuly.geo.v1.ImportService/SetImportShared) printf '%s\n' "/tokuly.geo.v1.ImportService/SetImportShared" ;;
    tokuly.geo.v1.ImportService/CancelImport) printf '%s\n' "/tokuly.geo.v1.ImportService/CancelImport" ;;
    tokuly.geo.v1.ImportService/UndoImport) printf '%s\n' "/tokuly.geo.v1.ImportService/UndoImport" ;;
    tokuly.geo.v1.LocationService/ReportLocations) printf '%s\n' "/tokuly.geo.v1.LocationService/ReportLocations" ;;
    tokuly.geo.v1.LocationService/StopSharing) printf '%s\n' "/tokuly.geo.v1.LocationService/StopSharing" ;;
    tokuly.geo.v1.LocationService/ListFriendLocations) printf '%s\n' "/tokuly.geo.v1.LocationService/ListFriendLocations" ;;
    tokuly.geo.v1.LocationService/WatchFriendLocations) printf '%s\n' "/tokuly.geo.v1.LocationService/WatchFriendLocations" ;;
    tokuly.geo.v1.LocationService/GetMyLocation) printf '%s\n' "/tokuly.geo.v1.LocationService/GetMyLocation" ;;
    tokuly.geo.v1.LocationService/GetGhostSettings) printf '%s\n' "/tokuly.geo.v1.LocationService/GetGhostSettings" ;;
    tokuly.geo.v1.LocationService/SetGhostMode) printf '%s\n' "/tokuly.geo.v1.LocationService/SetGhostMode" ;;
    tokuly.geo.v1.LocationService/ListGatherings) printf '%s\n' "/tokuly.geo.v1.LocationService/ListGatherings" ;;
    tokuly.geo.v1.LocationService/CreateLiveShare) printf '%s\n' "/tokuly.geo.v1.LocationService/CreateLiveShare" ;;
    tokuly.geo.v1.LocationService/ListLiveShares) printf '%s\n' "/tokuly.geo.v1.LocationService/ListLiveShares" ;;
    tokuly.geo.v1.LocationService/RevokeLiveShare) printf '%s\n' "/tokuly.geo.v1.LocationService/RevokeLiveShare" ;;
    tokuly.geo.v1.LocationService/GetLiveShare) printf '%s\n' "/tokuly.geo.v1.LocationService/GetLiveShare" ;;
    tokuly.geo.v1.LocationService/WatchLiveShare) printf '%s\n' "/tokuly.geo.v1.LocationService/WatchLiveShare" ;;
    tokuly.geo.v1.PlaceService/ListMyPlaces) printf '%s\n' "/tokuly.geo.v1.PlaceService/ListMyPlaces" ;;
    tokuly.geo.v1.PlaceService/CreatePlace) printf '%s\n' "/tokuly.geo.v1.PlaceService/CreatePlace" ;;
    tokuly.geo.v1.PlaceService/UpdatePlace) printf '%s\n' "/tokuly.geo.v1.PlaceService/UpdatePlace" ;;
    tokuly.geo.v1.PlaceService/DeletePlace) printf '%s\n' "/tokuly.geo.v1.PlaceService/DeletePlace" ;;
    tokuly.geo.v1.PlaceService/GetPlace) printf '%s\n' "/tokuly.geo.v1.PlaceService/GetPlace" ;;
    tokuly.geo.v1.PlaceService/SearchPlaces) printf '%s\n' "/tokuly.geo.v1.PlaceService/SearchPlaces" ;;
    tokuly.geo.v1.PlaceService/ListPlaceSuggestions) printf '%s\n' "/tokuly.geo.v1.PlaceService/ListPlaceSuggestions" ;;
    tokuly.geo.v1.PlaceService/DismissPlaceSuggestion) printf '%s\n' "/tokuly.geo.v1.PlaceService/DismissPlaceSuggestion" ;;
    tokuly.geo.v1.PlaceService/SavePlace) printf '%s\n' "/tokuly.geo.v1.PlaceService/SavePlace" ;;
    tokuly.geo.v1.PlaceService/UnsavePlace) printf '%s\n' "/tokuly.geo.v1.PlaceService/UnsavePlace" ;;
    tokuly.geo.v1.PlaceService/ListSavedPlaces) printf '%s\n' "/tokuly.geo.v1.PlaceService/ListSavedPlaces" ;;
    tokuly.geo.v1.PlaceService/ReverseGeocode) printf '%s\n' "/tokuly.geo.v1.PlaceService/ReverseGeocode" ;;
    tokuly.geo.v1.PlaceService/CheckIn) printf '%s\n' "/tokuly.geo.v1.PlaceService/CheckIn" ;;
    tokuly.geo.v1.SafetyService/CreatePlaceAlert) printf '%s\n' "/tokuly.geo.v1.SafetyService/CreatePlaceAlert" ;;
    tokuly.geo.v1.SafetyService/RespondPlaceAlert) printf '%s\n' "/tokuly.geo.v1.SafetyService/RespondPlaceAlert" ;;
    tokuly.geo.v1.SafetyService/ListPlaceAlerts) printf '%s\n' "/tokuly.geo.v1.SafetyService/ListPlaceAlerts" ;;
    tokuly.geo.v1.SafetyService/DeletePlaceAlert) printf '%s\n' "/tokuly.geo.v1.SafetyService/DeletePlaceAlert" ;;
    tokuly.geo.v1.SafetyService/TriggerSos) printf '%s\n' "/tokuly.geo.v1.SafetyService/TriggerSos" ;;
    tokuly.geo.v1.SafetyService/ResolveSos) printf '%s\n' "/tokuly.geo.v1.SafetyService/ResolveSos" ;;
    tokuly.geo.v1.SafetyService/GetActiveSos) printf '%s\n' "/tokuly.geo.v1.SafetyService/GetActiveSos" ;;
    tokuly.geo.v1.TripService/StartTrip) printf '%s\n' "/tokuly.geo.v1.TripService/StartTrip" ;;
    tokuly.geo.v1.TripService/EndTrip) printf '%s\n' "/tokuly.geo.v1.TripService/EndTrip" ;;
    tokuly.geo.v1.TripService/GetTrip) printf '%s\n' "/tokuly.geo.v1.TripService/GetTrip" ;;
    tokuly.geo.v1.TripService/ListActiveTrips) printf '%s\n' "/tokuly.geo.v1.TripService/ListActiveTrips" ;;
    tokuly.geo.v1.TripService/GetDirections) printf '%s\n' "/tokuly.geo.v1.TripService/GetDirections" ;;
    tokuly.identity.v1.AccountService/GetMe) printf '%s\n' "/tokuly.identity.v1.AccountService/GetMe" ;;
    tokuly.identity.v1.AccountService/UpdateProfile) printf '%s\n' "/tokuly.identity.v1.AccountService/UpdateProfile" ;;
    tokuly.identity.v1.AccountService/SetStatus) printf '%s\n' "/tokuly.identity.v1.AccountService/SetStatus" ;;
    tokuly.identity.v1.AccountService/GetSettings) printf '%s\n' "/tokuly.identity.v1.AccountService/GetSettings" ;;
    tokuly.identity.v1.AccountService/UpdateSettings) printf '%s\n' "/tokuly.identity.v1.AccountService/UpdateSettings" ;;
    tokuly.identity.v1.AccountService/SetBirthdate) printf '%s\n' "/tokuly.identity.v1.AccountService/SetBirthdate" ;;
    tokuly.identity.v1.AccountService/ChangePassword) printf '%s\n' "/tokuly.identity.v1.AccountService/ChangePassword" ;;
    tokuly.identity.v1.AccountService/ChangeEmail) printf '%s\n' "/tokuly.identity.v1.AccountService/ChangeEmail" ;;
    tokuly.identity.v1.AccountService/ListSessions) printf '%s\n' "/tokuly.identity.v1.AccountService/ListSessions" ;;
    tokuly.identity.v1.AccountService/RevokeSession) printf '%s\n' "/tokuly.identity.v1.AccountService/RevokeSession" ;;
    tokuly.identity.v1.AccountService/ListPasskeys) printf '%s\n' "/tokuly.identity.v1.AccountService/ListPasskeys" ;;
    tokuly.identity.v1.AccountService/DeletePasskey) printf '%s\n' "/tokuly.identity.v1.AccountService/DeletePasskey" ;;
    tokuly.identity.v1.AccountService/BeginTotpSetup) printf '%s\n' "/tokuly.identity.v1.AccountService/BeginTotpSetup" ;;
    tokuly.identity.v1.AccountService/EnableTotp) printf '%s\n' "/tokuly.identity.v1.AccountService/EnableTotp" ;;
    tokuly.identity.v1.AccountService/DisableTotp) printf '%s\n' "/tokuly.identity.v1.AccountService/DisableTotp" ;;
    tokuly.identity.v1.AccountService/ListSecurityEvents) printf '%s\n' "/tokuly.identity.v1.AccountService/ListSecurityEvents" ;;
    tokuly.identity.v1.AccountService/RequestAccountDeletion) printf '%s\n' "/tokuly.identity.v1.AccountService/RequestAccountDeletion" ;;
    tokuly.identity.v1.AccountService/CancelAccountDeletion) printf '%s\n' "/tokuly.identity.v1.AccountService/CancelAccountDeletion" ;;
    tokuly.identity.v1.AccountService/RequestDataExport) printf '%s\n' "/tokuly.identity.v1.AccountService/RequestDataExport" ;;
    tokuly.identity.v1.AccountService/ListDataExports) printf '%s\n' "/tokuly.identity.v1.AccountService/ListDataExports" ;;
    tokuly.identity.v1.AccountService/ListConnections) printf '%s\n' "/tokuly.identity.v1.AccountService/ListConnections" ;;
    tokuly.identity.v1.AccountService/BeginConnection) printf '%s\n' "/tokuly.identity.v1.AccountService/BeginConnection" ;;
    tokuly.identity.v1.AccountService/FinishConnection) printf '%s\n' "/tokuly.identity.v1.AccountService/FinishConnection" ;;
    tokuly.identity.v1.AccountService/DeleteConnection) printf '%s\n' "/tokuly.identity.v1.AccountService/DeleteConnection" ;;
    tokuly.identity.v1.AccountService/UpdateProfileExtras) printf '%s\n' "/tokuly.identity.v1.AccountService/UpdateProfileExtras" ;;
    tokuly.identity.v1.AccountService/PinSong) printf '%s\n' "/tokuly.identity.v1.AccountService/PinSong" ;;
    tokuly.identity.v1.AccountService/RecheckProfileLinks) printf '%s\n' "/tokuly.identity.v1.AccountService/RecheckProfileLinks" ;;
    tokuly.identity.v1.AuthService/SignUp) printf '%s\n' "/tokuly.identity.v1.AuthService/SignUp" ;;
    tokuly.identity.v1.AuthService/SignIn) printf '%s\n' "/tokuly.identity.v1.AuthService/SignIn" ;;
    tokuly.identity.v1.AuthService/RefreshToken) printf '%s\n' "/tokuly.identity.v1.AuthService/RefreshToken" ;;
    tokuly.identity.v1.AuthService/SignOut) printf '%s\n' "/tokuly.identity.v1.AuthService/SignOut" ;;
    tokuly.identity.v1.AuthService/CheckHandle) printf '%s\n' "/tokuly.identity.v1.AuthService/CheckHandle" ;;
    tokuly.identity.v1.AuthService/GetAuthCapabilities) printf '%s\n' "/tokuly.identity.v1.AuthService/GetAuthCapabilities" ;;
    tokuly.identity.v1.AuthService/BeginPasskeyRegistration) printf '%s\n' "/tokuly.identity.v1.AuthService/BeginPasskeyRegistration" ;;
    tokuly.identity.v1.AuthService/FinishPasskeyRegistration) printf '%s\n' "/tokuly.identity.v1.AuthService/FinishPasskeyRegistration" ;;
    tokuly.identity.v1.AuthService/BeginPasskeySignIn) printf '%s\n' "/tokuly.identity.v1.AuthService/BeginPasskeySignIn" ;;
    tokuly.identity.v1.AuthService/FinishPasskeySignIn) printf '%s\n' "/tokuly.identity.v1.AuthService/FinishPasskeySignIn" ;;
    tokuly.identity.v1.AuthService/RequestEmailVerification) printf '%s\n' "/tokuly.identity.v1.AuthService/RequestEmailVerification" ;;
    tokuly.identity.v1.AuthService/VerifyEmail) printf '%s\n' "/tokuly.identity.v1.AuthService/VerifyEmail" ;;
    tokuly.identity.v1.AuthService/RequestPasswordReset) printf '%s\n' "/tokuly.identity.v1.AuthService/RequestPasswordReset" ;;
    tokuly.identity.v1.AuthService/ResetPassword) printf '%s\n' "/tokuly.identity.v1.AuthService/ResetPassword" ;;
    tokuly.identity.v1.AuthService/StartDeviceLogin) printf '%s\n' "/tokuly.identity.v1.AuthService/StartDeviceLogin" ;;
    tokuly.identity.v1.AuthService/PollDeviceLogin) printf '%s\n' "/tokuly.identity.v1.AuthService/PollDeviceLogin" ;;
    tokuly.identity.v1.AuthService/GetDeviceLogin) printf '%s\n' "/tokuly.identity.v1.AuthService/GetDeviceLogin" ;;
    tokuly.identity.v1.AuthService/ApproveDeviceLogin) printf '%s\n' "/tokuly.identity.v1.AuthService/ApproveDeviceLogin" ;;
    tokuly.identity.v1.AuthService/ListDeviceAccounts) printf '%s\n' "/tokuly.identity.v1.AuthService/ListDeviceAccounts" ;;
    tokuly.identity.v1.AuthService/SwitchAccount) printf '%s\n' "/tokuly.identity.v1.AuthService/SwitchAccount" ;;
    tokuly.identity.v1.AuthService/RemoveDeviceAccount) printf '%s\n' "/tokuly.identity.v1.AuthService/RemoveDeviceAccount" ;;
    tokuly.identity.v1.AuthService/CreateWebHandoff) printf '%s\n' "/tokuly.identity.v1.AuthService/CreateWebHandoff" ;;
    tokuly.identity.v1.ProfileService/GetProfile) printf '%s\n' "/tokuly.identity.v1.ProfileService/GetProfile" ;;
    tokuly.identity.v1.ProfileService/BatchGetUsers) printf '%s\n' "/tokuly.identity.v1.ProfileService/BatchGetUsers" ;;
    tokuly.identity.v1.ProfileService/SearchUsers) printf '%s\n' "/tokuly.identity.v1.ProfileService/SearchUsers" ;;
    tokuly.identity.v1.ProfileService/RecordProfileView) printf '%s\n' "/tokuly.identity.v1.ProfileService/RecordProfileView" ;;
    tokuly.identity.v1.ProfileService/GetProfileViews) printf '%s\n' "/tokuly.identity.v1.ProfileService/GetProfileViews" ;;
    tokuly.identity.v1.ProfileService/ListProfilePrompts) printf '%s\n' "/tokuly.identity.v1.ProfileService/ListProfilePrompts" ;;
    tokuly.identity.v1.ProfileService/SuggestProfileTags) printf '%s\n' "/tokuly.identity.v1.ProfileService/SuggestProfileTags" ;;
    tokuly.live.v1.ClipService/CreateClip) printf '%s\n' "/tokuly.live.v1.ClipService/CreateClip" ;;
    tokuly.live.v1.ClipService/GetClip) printf '%s\n' "/tokuly.live.v1.ClipService/GetClip" ;;
    tokuly.live.v1.ClipService/UpdateClip) printf '%s\n' "/tokuly.live.v1.ClipService/UpdateClip" ;;
    tokuly.live.v1.ClipService/DeleteClip) printf '%s\n' "/tokuly.live.v1.ClipService/DeleteClip" ;;
    tokuly.live.v1.ClipService/ListClips) printf '%s\n' "/tokuly.live.v1.ClipService/ListClips" ;;
    tokuly.live.v1.LiveAnalyticsService/GetRealtimeStats) printf '%s\n' "/tokuly.live.v1.LiveAnalyticsService/GetRealtimeStats" ;;
    tokuly.live.v1.LiveAnalyticsService/GetStreamAnalytics) printf '%s\n' "/tokuly.live.v1.LiveAnalyticsService/GetStreamAnalytics" ;;
    tokuly.live.v1.LiveAnalyticsService/ListStreamReports) printf '%s\n' "/tokuly.live.v1.LiveAnalyticsService/ListStreamReports" ;;
    tokuly.live.v1.LiveChatService/SendChatMessage) printf '%s\n' "/tokuly.live.v1.LiveChatService/SendChatMessage" ;;
    tokuly.live.v1.LiveChatService/ListChatMessages) printf '%s\n' "/tokuly.live.v1.LiveChatService/ListChatMessages" ;;
    tokuly.live.v1.LiveChatService/ListChatReplay) printf '%s\n' "/tokuly.live.v1.LiveChatService/ListChatReplay" ;;
    tokuly.live.v1.LiveChatService/DeleteChatMessage) printf '%s\n' "/tokuly.live.v1.LiveChatService/DeleteChatMessage" ;;
    tokuly.live.v1.LiveChatService/PinChatMessage) printf '%s\n' "/tokuly.live.v1.LiveChatService/PinChatMessage" ;;
    tokuly.live.v1.LiveChatService/UnpinChatMessage) printf '%s\n' "/tokuly.live.v1.LiveChatService/UnpinChatMessage" ;;
    tokuly.live.v1.LiveChatService/UpdateChatSettings) printf '%s\n' "/tokuly.live.v1.LiveChatService/UpdateChatSettings" ;;
    tokuly.live.v1.LiveChatService/GetBannedWords) printf '%s\n' "/tokuly.live.v1.LiveChatService/GetBannedWords" ;;
    tokuly.live.v1.LiveChatService/SetBannedWords) printf '%s\n' "/tokuly.live.v1.LiveChatService/SetBannedWords" ;;
    tokuly.live.v1.LiveChatService/RestrictChatUser) printf '%s\n' "/tokuly.live.v1.LiveChatService/RestrictChatUser" ;;
    tokuly.live.v1.LiveChatService/UnrestrictChatUser) printf '%s\n' "/tokuly.live.v1.LiveChatService/UnrestrictChatUser" ;;
    tokuly.live.v1.LiveChatService/ListChatRestrictions) printf '%s\n' "/tokuly.live.v1.LiveChatService/ListChatRestrictions" ;;
    tokuly.live.v1.LiveChatService/AddModerator) printf '%s\n' "/tokuly.live.v1.LiveChatService/AddModerator" ;;
    tokuly.live.v1.LiveChatService/RemoveModerator) printf '%s\n' "/tokuly.live.v1.LiveChatService/RemoveModerator" ;;
    tokuly.live.v1.LiveChatService/ListModerators) printf '%s\n' "/tokuly.live.v1.LiveChatService/ListModerators" ;;
    tokuly.live.v1.LiveGiftService/GetGiftTiers) printf '%s\n' "/tokuly.live.v1.LiveGiftService/GetGiftTiers" ;;
    tokuly.live.v1.LiveGiftService/SendGift) printf '%s\n' "/tokuly.live.v1.LiveGiftService/SendGift" ;;
    tokuly.live.v1.LiveGiftService/ListSentGifts) printf '%s\n' "/tokuly.live.v1.LiveGiftService/ListSentGifts" ;;
    tokuly.live.v1.LiveGiftService/ListReceivedGifts) printf '%s\n' "/tokuly.live.v1.LiveGiftService/ListReceivedGifts" ;;
    tokuly.live.v1.LiveGiftService/ListTopSupporters) printf '%s\n' "/tokuly.live.v1.LiveGiftService/ListTopSupporters" ;;
    tokuly.live.v1.LivePollService/CreatePoll) printf '%s\n' "/tokuly.live.v1.LivePollService/CreatePoll" ;;
    tokuly.live.v1.LivePollService/VotePoll) printf '%s\n' "/tokuly.live.v1.LivePollService/VotePoll" ;;
    tokuly.live.v1.LivePollService/EndPoll) printf '%s\n' "/tokuly.live.v1.LivePollService/EndPoll" ;;
    tokuly.live.v1.LivePollService/ListPolls) printf '%s\n' "/tokuly.live.v1.LivePollService/ListPolls" ;;
    tokuly.live.v1.LiveStreamService/CreateStream) printf '%s\n' "/tokuly.live.v1.LiveStreamService/CreateStream" ;;
    tokuly.live.v1.LiveStreamService/UpdateStream) printf '%s\n' "/tokuly.live.v1.LiveStreamService/UpdateStream" ;;
    tokuly.live.v1.LiveStreamService/DeleteStream) printf '%s\n' "/tokuly.live.v1.LiveStreamService/DeleteStream" ;;
    tokuly.live.v1.LiveStreamService/GetStream) printf '%s\n' "/tokuly.live.v1.LiveStreamService/GetStream" ;;
    tokuly.live.v1.LiveStreamService/ListChannelStreams) printf '%s\n' "/tokuly.live.v1.LiveStreamService/ListChannelStreams" ;;
    tokuly.live.v1.LiveStreamService/ListLiveStreams) printf '%s\n' "/tokuly.live.v1.LiveStreamService/ListLiveStreams" ;;
    tokuly.live.v1.LiveStreamService/ListUpcomingStreams) printf '%s\n' "/tokuly.live.v1.LiveStreamService/ListUpcomingStreams" ;;
    tokuly.live.v1.LiveStreamService/ListSubscribedStreams) printf '%s\n' "/tokuly.live.v1.LiveStreamService/ListSubscribedStreams" ;;
    tokuly.live.v1.LiveStreamService/ListFriendStreams) printf '%s\n' "/tokuly.live.v1.LiveStreamService/ListFriendStreams" ;;
    tokuly.live.v1.LiveStreamService/GetIngestInfo) printf '%s\n' "/tokuly.live.v1.LiveStreamService/GetIngestInfo" ;;
    tokuly.live.v1.LiveStreamService/RotateStreamKey) printf '%s\n' "/tokuly.live.v1.LiveStreamService/RotateStreamKey" ;;
    tokuly.live.v1.LiveStreamService/StartStream) printf '%s\n' "/tokuly.live.v1.LiveStreamService/StartStream" ;;
    tokuly.live.v1.LiveStreamService/EndStream) printf '%s\n' "/tokuly.live.v1.LiveStreamService/EndStream" ;;
    tokuly.live.v1.LiveStreamService/SetReminder) printf '%s\n' "/tokuly.live.v1.LiveStreamService/SetReminder" ;;
    tokuly.live.v1.LiveStreamService/ReportWatching) printf '%s\n' "/tokuly.live.v1.LiveStreamService/ReportWatching" ;;
    tokuly.live.v1.LiveStreamService/ListViewers) printf '%s\n' "/tokuly.live.v1.LiveStreamService/ListViewers" ;;
    tokuly.live.v1.LiveStreamService/RaidStream) printf '%s\n' "/tokuly.live.v1.LiveStreamService/RaidStream" ;;
    tokuly.live.v1.LiveStreamService/GetRaidSettings) printf '%s\n' "/tokuly.live.v1.LiveStreamService/GetRaidSettings" ;;
    tokuly.live.v1.LiveStreamService/SetRaidSettings) printf '%s\n' "/tokuly.live.v1.LiveStreamService/SetRaidSettings" ;;
    tokuly.live.v1.OverlayService/ListOverlayPresets) printf '%s\n' "/tokuly.live.v1.OverlayService/ListOverlayPresets" ;;
    tokuly.live.v1.OverlayService/ListOverlays) printf '%s\n' "/tokuly.live.v1.OverlayService/ListOverlays" ;;
    tokuly.live.v1.OverlayService/CreateOverlay) printf '%s\n' "/tokuly.live.v1.OverlayService/CreateOverlay" ;;
    tokuly.live.v1.OverlayService/UpdateOverlay) printf '%s\n' "/tokuly.live.v1.OverlayService/UpdateOverlay" ;;
    tokuly.live.v1.OverlayService/DeleteOverlay) printf '%s\n' "/tokuly.live.v1.OverlayService/DeleteOverlay" ;;
    tokuly.live.v1.OverlayService/RotateOverlayToken) printf '%s\n' "/tokuly.live.v1.OverlayService/RotateOverlayToken" ;;
    tokuly.live.v1.OverlayService/GetOverlay) printf '%s\n' "/tokuly.live.v1.OverlayService/GetOverlay" ;;
    tokuly.live.v1.OverlayService/SendTestAlert) printf '%s\n' "/tokuly.live.v1.OverlayService/SendTestAlert" ;;
    tokuly.media.v1.MediaService/CreateUpload) printf '%s\n' "/tokuly.media.v1.MediaService/CreateUpload" ;;
    tokuly.media.v1.MediaService/GetUploadParts) printf '%s\n' "/tokuly.media.v1.MediaService/GetUploadParts" ;;
    tokuly.media.v1.MediaService/CompleteUpload) printf '%s\n' "/tokuly.media.v1.MediaService/CompleteUpload" ;;
    tokuly.media.v1.MediaService/AbortUpload) printf '%s\n' "/tokuly.media.v1.MediaService/AbortUpload" ;;
    tokuly.media.v1.MediaService/GetAsset) printf '%s\n' "/tokuly.media.v1.MediaService/GetAsset" ;;
    tokuly.media.v1.MediaService/BatchGetAssets) printf '%s\n' "/tokuly.media.v1.MediaService/BatchGetAssets" ;;
    tokuly.media.v1.MediaService/WatchAsset) printf '%s\n' "/tokuly.media.v1.MediaService/WatchAsset" ;;
    tokuly.media.v1.MediaService/DeleteAsset) printf '%s\n' "/tokuly.media.v1.MediaService/DeleteAsset" ;;
    tokuly.media.v1.MediaService/GetLinkPreview) printf '%s\n' "/tokuly.media.v1.MediaService/GetLinkPreview" ;;
    tokuly.moments.v1.MomentAdminService/ListPromptRegions) printf '%s\n' "/tokuly.moments.v1.MomentAdminService/ListPromptRegions" ;;
    tokuly.moments.v1.MomentAdminService/SendPromptNow) printf '%s\n' "/tokuly.moments.v1.MomentAdminService/SendPromptNow" ;;
    tokuly.moments.v1.MomentReactionService/React) printf '%s\n' "/tokuly.moments.v1.MomentReactionService/React" ;;
    tokuly.moments.v1.MomentReactionService/RemoveReaction) printf '%s\n' "/tokuly.moments.v1.MomentReactionService/RemoveReaction" ;;
    tokuly.moments.v1.MomentReactionService/ListReactions) printf '%s\n' "/tokuly.moments.v1.MomentReactionService/ListReactions" ;;
    tokuly.moments.v1.MomentReactionService/ListRealmojis) printf '%s\n' "/tokuly.moments.v1.MomentReactionService/ListRealmojis" ;;
    tokuly.moments.v1.MomentReactionService/SetRealmoji) printf '%s\n' "/tokuly.moments.v1.MomentReactionService/SetRealmoji" ;;
    tokuly.moments.v1.MomentReactionService/DeleteRealmoji) printf '%s\n' "/tokuly.moments.v1.MomentReactionService/DeleteRealmoji" ;;
    tokuly.moments.v1.MomentService/GetToday) printf '%s\n' "/tokuly.moments.v1.MomentService/GetToday" ;;
    tokuly.moments.v1.MomentService/PostMoment) printf '%s\n' "/tokuly.moments.v1.MomentService/PostMoment" ;;
    tokuly.moments.v1.MomentService/DeleteMoment) printf '%s\n' "/tokuly.moments.v1.MomentService/DeleteMoment" ;;
    tokuly.moments.v1.MomentService/GetMoment) printf '%s\n' "/tokuly.moments.v1.MomentService/GetMoment" ;;
    tokuly.moments.v1.MomentService/ListFriendMoments) printf '%s\n' "/tokuly.moments.v1.MomentService/ListFriendMoments" ;;
    tokuly.moments.v1.MomentService/ListMapMoments) printf '%s\n' "/tokuly.moments.v1.MomentService/ListMapMoments" ;;
    tokuly.moments.v1.MomentService/GetCalendar) printf '%s\n' "/tokuly.moments.v1.MomentService/GetCalendar" ;;
    tokuly.moments.v1.MomentService/GetMomentSettings) printf '%s\n' "/tokuly.moments.v1.MomentService/GetMomentSettings" ;;
    tokuly.moments.v1.MomentService/UpdateMomentSettings) printf '%s\n' "/tokuly.moments.v1.MomentService/UpdateMomentSettings" ;;
    tokuly.notes.v1.AntennaService/CreateAntenna) printf '%s\n' "/tokuly.notes.v1.AntennaService/CreateAntenna" ;;
    tokuly.notes.v1.AntennaService/UpdateAntenna) printf '%s\n' "/tokuly.notes.v1.AntennaService/UpdateAntenna" ;;
    tokuly.notes.v1.AntennaService/DeleteAntenna) printf '%s\n' "/tokuly.notes.v1.AntennaService/DeleteAntenna" ;;
    tokuly.notes.v1.AntennaService/GetAntenna) printf '%s\n' "/tokuly.notes.v1.AntennaService/GetAntenna" ;;
    tokuly.notes.v1.AntennaService/ListAntennas) printf '%s\n' "/tokuly.notes.v1.AntennaService/ListAntennas" ;;
    tokuly.notes.v1.AntennaService/GetAntennaTimeline) printf '%s\n' "/tokuly.notes.v1.AntennaService/GetAntennaTimeline" ;;
    tokuly.notes.v1.ClipService/CreateClip) printf '%s\n' "/tokuly.notes.v1.ClipService/CreateClip" ;;
    tokuly.notes.v1.ClipService/UpdateClip) printf '%s\n' "/tokuly.notes.v1.ClipService/UpdateClip" ;;
    tokuly.notes.v1.ClipService/DeleteClip) printf '%s\n' "/tokuly.notes.v1.ClipService/DeleteClip" ;;
    tokuly.notes.v1.ClipService/GetClip) printf '%s\n' "/tokuly.notes.v1.ClipService/GetClip" ;;
    tokuly.notes.v1.ClipService/ListClips) printf '%s\n' "/tokuly.notes.v1.ClipService/ListClips" ;;
    tokuly.notes.v1.ClipService/AddNoteToClip) printf '%s\n' "/tokuly.notes.v1.ClipService/AddNoteToClip" ;;
    tokuly.notes.v1.ClipService/RemoveNoteFromClip) printf '%s\n' "/tokuly.notes.v1.ClipService/RemoveNoteFromClip" ;;
    tokuly.notes.v1.ClipService/GetClipNotes) printf '%s\n' "/tokuly.notes.v1.ClipService/GetClipNotes" ;;
    tokuly.notes.v1.ClipService/ListNoteClips) printf '%s\n' "/tokuly.notes.v1.ClipService/ListNoteClips" ;;
    tokuly.notes.v1.NoteChannelService/CreateChannel) printf '%s\n' "/tokuly.notes.v1.NoteChannelService/CreateChannel" ;;
    tokuly.notes.v1.NoteChannelService/UpdateChannel) printf '%s\n' "/tokuly.notes.v1.NoteChannelService/UpdateChannel" ;;
    tokuly.notes.v1.NoteChannelService/ArchiveChannel) printf '%s\n' "/tokuly.notes.v1.NoteChannelService/ArchiveChannel" ;;
    tokuly.notes.v1.NoteChannelService/GetChannel) printf '%s\n' "/tokuly.notes.v1.NoteChannelService/GetChannel" ;;
    tokuly.notes.v1.NoteChannelService/ListChannels) printf '%s\n' "/tokuly.notes.v1.NoteChannelService/ListChannels" ;;
    tokuly.notes.v1.NoteChannelService/FollowChannel) printf '%s\n' "/tokuly.notes.v1.NoteChannelService/FollowChannel" ;;
    tokuly.notes.v1.NoteChannelService/UnfollowChannel) printf '%s\n' "/tokuly.notes.v1.NoteChannelService/UnfollowChannel" ;;
    tokuly.notes.v1.NoteChannelService/AddChannelModerator) printf '%s\n' "/tokuly.notes.v1.NoteChannelService/AddChannelModerator" ;;
    tokuly.notes.v1.NoteChannelService/RemoveChannelModerator) printf '%s\n' "/tokuly.notes.v1.NoteChannelService/RemoveChannelModerator" ;;
    tokuly.notes.v1.NoteChannelService/ListChannelModerators) printf '%s\n' "/tokuly.notes.v1.NoteChannelService/ListChannelModerators" ;;
    tokuly.notes.v1.NoteChannelService/PinChannelNote) printf '%s\n' "/tokuly.notes.v1.NoteChannelService/PinChannelNote" ;;
    tokuly.notes.v1.NoteChannelService/UnpinChannelNote) printf '%s\n' "/tokuly.notes.v1.NoteChannelService/UnpinChannelNote" ;;
    tokuly.notes.v1.NoteChannelService/RemoveChannelNote) printf '%s\n' "/tokuly.notes.v1.NoteChannelService/RemoveChannelNote" ;;
    tokuly.notes.v1.NoteChannelService/GetChannelTimeline) printf '%s\n' "/tokuly.notes.v1.NoteChannelService/GetChannelTimeline" ;;
    tokuly.notes.v1.NoteDraftService/SaveDraft) printf '%s\n' "/tokuly.notes.v1.NoteDraftService/SaveDraft" ;;
    tokuly.notes.v1.NoteDraftService/GetDraft) printf '%s\n' "/tokuly.notes.v1.NoteDraftService/GetDraft" ;;
    tokuly.notes.v1.NoteDraftService/ListDrafts) printf '%s\n' "/tokuly.notes.v1.NoteDraftService/ListDrafts" ;;
    tokuly.notes.v1.NoteDraftService/DeleteDraft) printf '%s\n' "/tokuly.notes.v1.NoteDraftService/DeleteDraft" ;;
    tokuly.notes.v1.NoteDraftService/PublishDraft) printf '%s\n' "/tokuly.notes.v1.NoteDraftService/PublishDraft" ;;
    tokuly.notes.v1.NoteListService/CreateList) printf '%s\n' "/tokuly.notes.v1.NoteListService/CreateList" ;;
    tokuly.notes.v1.NoteListService/UpdateList) printf '%s\n' "/tokuly.notes.v1.NoteListService/UpdateList" ;;
    tokuly.notes.v1.NoteListService/DeleteList) printf '%s\n' "/tokuly.notes.v1.NoteListService/DeleteList" ;;
    tokuly.notes.v1.NoteListService/GetList) printf '%s\n' "/tokuly.notes.v1.NoteListService/GetList" ;;
    tokuly.notes.v1.NoteListService/ListLists) printf '%s\n' "/tokuly.notes.v1.NoteListService/ListLists" ;;
    tokuly.notes.v1.NoteListService/ListFollowedLists) printf '%s\n' "/tokuly.notes.v1.NoteListService/ListFollowedLists" ;;
    tokuly.notes.v1.NoteListService/ListListsContainingMe) printf '%s\n' "/tokuly.notes.v1.NoteListService/ListListsContainingMe" ;;
    tokuly.notes.v1.NoteListService/AddListMembers) printf '%s\n' "/tokuly.notes.v1.NoteListService/AddListMembers" ;;
    tokuly.notes.v1.NoteListService/RemoveListMembers) printf '%s\n' "/tokuly.notes.v1.NoteListService/RemoveListMembers" ;;
    tokuly.notes.v1.NoteListService/ListListMembers) printf '%s\n' "/tokuly.notes.v1.NoteListService/ListListMembers" ;;
    tokuly.notes.v1.NoteListService/LeaveList) printf '%s\n' "/tokuly.notes.v1.NoteListService/LeaveList" ;;
    tokuly.notes.v1.NoteListService/FollowList) printf '%s\n' "/tokuly.notes.v1.NoteListService/FollowList" ;;
    tokuly.notes.v1.NoteListService/UnfollowList) printf '%s\n' "/tokuly.notes.v1.NoteListService/UnfollowList" ;;
    tokuly.notes.v1.NoteListService/GetListTimeline) printf '%s\n' "/tokuly.notes.v1.NoteListService/GetListTimeline" ;;
    tokuly.notes.v1.NoteMuteService/GetMuteSettings) printf '%s\n' "/tokuly.notes.v1.NoteMuteService/GetMuteSettings" ;;
    tokuly.notes.v1.NoteMuteService/UpdateMutedWords) printf '%s\n' "/tokuly.notes.v1.NoteMuteService/UpdateMutedWords" ;;
    tokuly.notes.v1.NoteMuteService/MuteThread) printf '%s\n' "/tokuly.notes.v1.NoteMuteService/MuteThread" ;;
    tokuly.notes.v1.NoteMuteService/UnmuteThread) printf '%s\n' "/tokuly.notes.v1.NoteMuteService/UnmuteThread" ;;
    tokuly.notes.v1.NoteMuteService/HideRenotesFrom) printf '%s\n' "/tokuly.notes.v1.NoteMuteService/HideRenotesFrom" ;;
    tokuly.notes.v1.NoteMuteService/ShowRenotesFrom) printf '%s\n' "/tokuly.notes.v1.NoteMuteService/ShowRenotesFrom" ;;
    tokuly.notes.v1.NoteService/GetNoteRules) printf '%s\n' "/tokuly.notes.v1.NoteService/GetNoteRules" ;;
    tokuly.notes.v1.NoteService/AgreeToNoteRules) printf '%s\n' "/tokuly.notes.v1.NoteService/AgreeToNoteRules" ;;
    tokuly.notes.v1.NoteService/CreateNote) printf '%s\n' "/tokuly.notes.v1.NoteService/CreateNote" ;;
    tokuly.notes.v1.NoteService/DeleteNote) printf '%s\n' "/tokuly.notes.v1.NoteService/DeleteNote" ;;
    tokuly.notes.v1.NoteService/SetNoteVisibility) printf '%s\n' "/tokuly.notes.v1.NoteService/SetNoteVisibility" ;;
    tokuly.notes.v1.NoteService/PinNote) printf '%s\n' "/tokuly.notes.v1.NoteService/PinNote" ;;
    tokuly.notes.v1.NoteService/UnpinNote) printf '%s\n' "/tokuly.notes.v1.NoteService/UnpinNote" ;;
    tokuly.notes.v1.NoteService/EditNote) printf '%s\n' "/tokuly.notes.v1.NoteService/EditNote" ;;
    tokuly.notes.v1.NoteService/ListNoteEdits) printf '%s\n' "/tokuly.notes.v1.NoteService/ListNoteEdits" ;;
    tokuly.notes.v1.NoteService/RedraftNote) printf '%s\n' "/tokuly.notes.v1.NoteService/RedraftNote" ;;
    tokuly.notes.v1.NoteService/VotePoll) printf '%s\n' "/tokuly.notes.v1.NoteService/VotePoll" ;;
    tokuly.notes.v1.NoteService/GetNoteAnalytics) printf '%s\n' "/tokuly.notes.v1.NoteService/GetNoteAnalytics" ;;
    tokuly.notes.v1.NoteService/GetNote) printf '%s\n' "/tokuly.notes.v1.NoteService/GetNote" ;;
    tokuly.notes.v1.NoteService/BatchGetNotes) printf '%s\n' "/tokuly.notes.v1.NoteService/BatchGetNotes" ;;
    tokuly.notes.v1.NoteService/GetNoteThread) printf '%s\n' "/tokuly.notes.v1.NoteService/GetNoteThread" ;;
    tokuly.notes.v1.NoteService/ListNoteQuotes) printf '%s\n' "/tokuly.notes.v1.NoteService/ListNoteQuotes" ;;
    tokuly.notes.v1.NoteService/RecordNoteViews) printf '%s\n' "/tokuly.notes.v1.NoteService/RecordNoteViews" ;;
    tokuly.notes.v1.NoteService/LikeNote) printf '%s\n' "/tokuly.notes.v1.NoteService/LikeNote" ;;
    tokuly.notes.v1.NoteService/UnlikeNote) printf '%s\n' "/tokuly.notes.v1.NoteService/UnlikeNote" ;;
    tokuly.notes.v1.NoteService/RenoteNote) printf '%s\n' "/tokuly.notes.v1.NoteService/RenoteNote" ;;
    tokuly.notes.v1.NoteService/UndoRenote) printf '%s\n' "/tokuly.notes.v1.NoteService/UndoRenote" ;;
    tokuly.notes.v1.NoteService/ListNoteLikers) printf '%s\n' "/tokuly.notes.v1.NoteService/ListNoteLikers" ;;
    tokuly.notes.v1.NoteService/ListNoteRenoters) printf '%s\n' "/tokuly.notes.v1.NoteService/ListNoteRenoters" ;;
    tokuly.notes.v1.NoteService/GetHomeTimeline) printf '%s\n' "/tokuly.notes.v1.NoteService/GetHomeTimeline" ;;
    tokuly.notes.v1.NoteService/GetFollowingTimeline) printf '%s\n' "/tokuly.notes.v1.NoteService/GetFollowingTimeline" ;;
    tokuly.notes.v1.NoteService/GetGlobalTimeline) printf '%s\n' "/tokuly.notes.v1.NoteService/GetGlobalTimeline" ;;
    tokuly.notes.v1.NoteService/GetUserTimeline) printf '%s\n' "/tokuly.notes.v1.NoteService/GetUserTimeline" ;;
    tokuly.notes.v1.NoteService/GetHashtagTimeline) printf '%s\n' "/tokuly.notes.v1.NoteService/GetHashtagTimeline" ;;
    tokuly.notes.v1.NoteService/GetMentionsTimeline) printf '%s\n' "/tokuly.notes.v1.NoteService/GetMentionsTimeline" ;;
    tokuly.notes.v1.NoteService/ListTrendingHashtags) printf '%s\n' "/tokuly.notes.v1.NoteService/ListTrendingHashtags" ;;
    tokuly.notes.v1.NoteService/ListTrendingNotes) printf '%s\n' "/tokuly.notes.v1.NoteService/ListTrendingNotes" ;;
    tokuly.notes.v1.NoteService/SearchHashtags) printf '%s\n' "/tokuly.notes.v1.NoteService/SearchHashtags" ;;
    tokuly.notes.v1.StoryService/CreateStory) printf '%s\n' "/tokuly.notes.v1.StoryService/CreateStory" ;;
    tokuly.notes.v1.StoryService/DeleteStory) printf '%s\n' "/tokuly.notes.v1.StoryService/DeleteStory" ;;
    tokuly.notes.v1.StoryService/GetStory) printf '%s\n' "/tokuly.notes.v1.StoryService/GetStory" ;;
    tokuly.notes.v1.StoryService/GetStoryTray) printf '%s\n' "/tokuly.notes.v1.StoryService/GetStoryTray" ;;
    tokuly.notes.v1.StoryService/ListUserStories) printf '%s\n' "/tokuly.notes.v1.StoryService/ListUserStories" ;;
    tokuly.notes.v1.StoryService/MarkStoryViewed) printf '%s\n' "/tokuly.notes.v1.StoryService/MarkStoryViewed" ;;
    tokuly.notes.v1.StoryService/ListStoryViewers) printf '%s\n' "/tokuly.notes.v1.StoryService/ListStoryViewers" ;;
    tokuly.notes.v1.StoryService/ReactToStory) printf '%s\n' "/tokuly.notes.v1.StoryService/ReactToStory" ;;
    tokuly.notes.v1.StoryService/RemoveStoryReaction) printf '%s\n' "/tokuly.notes.v1.StoryService/RemoveStoryReaction" ;;
    tokuly.notes.v1.StoryService/GetStoryCalendar) printf '%s\n' "/tokuly.notes.v1.StoryService/GetStoryCalendar" ;;
    tokuly.notes.v1.StoryService/ListArchivedStories) printf '%s\n' "/tokuly.notes.v1.StoryService/ListArchivedStories" ;;
    tokuly.notes.v1.StoryService/CreateHighlight) printf '%s\n' "/tokuly.notes.v1.StoryService/CreateHighlight" ;;
    tokuly.notes.v1.StoryService/UpdateHighlight) printf '%s\n' "/tokuly.notes.v1.StoryService/UpdateHighlight" ;;
    tokuly.notes.v1.StoryService/DeleteHighlight) printf '%s\n' "/tokuly.notes.v1.StoryService/DeleteHighlight" ;;
    tokuly.notes.v1.StoryService/ReorderHighlights) printf '%s\n' "/tokuly.notes.v1.StoryService/ReorderHighlights" ;;
    tokuly.notes.v1.StoryService/ListHighlights) printf '%s\n' "/tokuly.notes.v1.StoryService/ListHighlights" ;;
    tokuly.notes.v1.StoryService/GetHighlight) printf '%s\n' "/tokuly.notes.v1.StoryService/GetHighlight" ;;
    tokuly.notify.v1.InboxService/ListNotifications) printf '%s\n' "/tokuly.notify.v1.InboxService/ListNotifications" ;;
    tokuly.notify.v1.InboxService/GetUnreadCount) printf '%s\n' "/tokuly.notify.v1.InboxService/GetUnreadCount" ;;
    tokuly.notify.v1.InboxService/MarkRead) printf '%s\n' "/tokuly.notify.v1.InboxService/MarkRead" ;;
    tokuly.notify.v1.InboxService/DeleteNotifications) printf '%s\n' "/tokuly.notify.v1.InboxService/DeleteNotifications" ;;
    tokuly.notify.v1.InboxService/ClearNotifications) printf '%s\n' "/tokuly.notify.v1.InboxService/ClearNotifications" ;;
    tokuly.notify.v1.PreferencesService/GetPreferences) printf '%s\n' "/tokuly.notify.v1.PreferencesService/GetPreferences" ;;
    tokuly.notify.v1.PreferencesService/UpdatePreferences) printf '%s\n' "/tokuly.notify.v1.PreferencesService/UpdatePreferences" ;;
    tokuly.notify.v1.PreferencesService/PausePush) printf '%s\n' "/tokuly.notify.v1.PreferencesService/PausePush" ;;
    tokuly.notify.v1.PreferencesService/ResumePush) printf '%s\n' "/tokuly.notify.v1.PreferencesService/ResumePush" ;;
    tokuly.notify.v1.PreferencesService/MuteUser) printf '%s\n' "/tokuly.notify.v1.PreferencesService/MuteUser" ;;
    tokuly.notify.v1.PreferencesService/UnmuteUser) printf '%s\n' "/tokuly.notify.v1.PreferencesService/UnmuteUser" ;;
    tokuly.notify.v1.PreferencesService/ListMutedUsers) printf '%s\n' "/tokuly.notify.v1.PreferencesService/ListMutedUsers" ;;
    tokuly.notify.v1.PushService/GetPushConfig) printf '%s\n' "/tokuly.notify.v1.PushService/GetPushConfig" ;;
    tokuly.notify.v1.PushService/RegisterDevice) printf '%s\n' "/tokuly.notify.v1.PushService/RegisterDevice" ;;
    tokuly.notify.v1.PushService/UnregisterDevice) printf '%s\n' "/tokuly.notify.v1.PushService/UnregisterDevice" ;;
    tokuly.notify.v1.PushService/ListDevices) printf '%s\n' "/tokuly.notify.v1.PushService/ListDevices" ;;
    tokuly.notify.v1.PushService/SendTestPush) printf '%s\n' "/tokuly.notify.v1.PushService/SendTestPush" ;;
    tokuly.plans.v1.AnniversaryService/CreateCountdown) printf '%s\n' "/tokuly.plans.v1.AnniversaryService/CreateCountdown" ;;
    tokuly.plans.v1.AnniversaryService/UpdateCountdown) printf '%s\n' "/tokuly.plans.v1.AnniversaryService/UpdateCountdown" ;;
    tokuly.plans.v1.AnniversaryService/DeleteCountdown) printf '%s\n' "/tokuly.plans.v1.AnniversaryService/DeleteCountdown" ;;
    tokuly.plans.v1.AnniversaryService/GetCountdown) printf '%s\n' "/tokuly.plans.v1.AnniversaryService/GetCountdown" ;;
    tokuly.plans.v1.AnniversaryService/ListCountdowns) printf '%s\n' "/tokuly.plans.v1.AnniversaryService/ListCountdowns" ;;
    tokuly.plans.v1.AnniversaryService/StartFriendshipCounter) printf '%s\n' "/tokuly.plans.v1.AnniversaryService/StartFriendshipCounter" ;;
    tokuly.plans.v1.AnniversaryService/InviteCouple) printf '%s\n' "/tokuly.plans.v1.AnniversaryService/InviteCouple" ;;
    tokuly.plans.v1.AnniversaryService/RespondCoupleInvite) printf '%s\n' "/tokuly.plans.v1.AnniversaryService/RespondCoupleInvite" ;;
    tokuly.plans.v1.AnniversaryService/UpdateAnniversary) printf '%s\n' "/tokuly.plans.v1.AnniversaryService/UpdateAnniversary" ;;
    tokuly.plans.v1.AnniversaryService/EndAnniversary) printf '%s\n' "/tokuly.plans.v1.AnniversaryService/EndAnniversary" ;;
    tokuly.plans.v1.AnniversaryService/ListAnniversaries) printf '%s\n' "/tokuly.plans.v1.AnniversaryService/ListAnniversaries" ;;
    tokuly.plans.v1.AnniversaryService/ListBirthdays) printf '%s\n' "/tokuly.plans.v1.AnniversaryService/ListBirthdays" ;;
    tokuly.plans.v1.AnniversaryService/GetPlansSettings) printf '%s\n' "/tokuly.plans.v1.AnniversaryService/GetPlansSettings" ;;
    tokuly.plans.v1.AnniversaryService/UpdatePlansSettings) printf '%s\n' "/tokuly.plans.v1.AnniversaryService/UpdatePlansSettings" ;;
    tokuly.plans.v1.CalendarService/GetCalendar) printf '%s\n' "/tokuly.plans.v1.CalendarService/GetCalendar" ;;
    tokuly.plans.v1.FreeService/SetFreeStatus) printf '%s\n' "/tokuly.plans.v1.FreeService/SetFreeStatus" ;;
    tokuly.plans.v1.FreeService/ClearFreeStatus) printf '%s\n' "/tokuly.plans.v1.FreeService/ClearFreeStatus" ;;
    tokuly.plans.v1.FreeService/GetFreeStatus) printf '%s\n' "/tokuly.plans.v1.FreeService/GetFreeStatus" ;;
    tokuly.plans.v1.FreeService/ListFreeFriends) printf '%s\n' "/tokuly.plans.v1.FreeService/ListFreeFriends" ;;
    tokuly.plans.v1.FreeService/AnswerFreeStatus) printf '%s\n' "/tokuly.plans.v1.FreeService/AnswerFreeStatus" ;;
    tokuly.plans.v1.FreeService/ListFreeAnswers) printf '%s\n' "/tokuly.plans.v1.FreeService/ListFreeAnswers" ;;
    tokuly.plans.v1.FreeService/SetFreeAlert) printf '%s\n' "/tokuly.plans.v1.FreeService/SetFreeAlert" ;;
    tokuly.plans.v1.FreeService/ListFreeAlerts) printf '%s\n' "/tokuly.plans.v1.FreeService/ListFreeAlerts" ;;
    tokuly.plans.v1.PlanService/CreatePlan) printf '%s\n' "/tokuly.plans.v1.PlanService/CreatePlan" ;;
    tokuly.plans.v1.PlanService/GetPlan) printf '%s\n' "/tokuly.plans.v1.PlanService/GetPlan" ;;
    tokuly.plans.v1.PlanService/UpdatePlan) printf '%s\n' "/tokuly.plans.v1.PlanService/UpdatePlan" ;;
    tokuly.plans.v1.PlanService/CancelPlan) printf '%s\n' "/tokuly.plans.v1.PlanService/CancelPlan" ;;
    tokuly.plans.v1.PlanService/ListPlans) printf '%s\n' "/tokuly.plans.v1.PlanService/ListPlans" ;;
    tokuly.plans.v1.PlanService/InviteToPlan) printf '%s\n' "/tokuly.plans.v1.PlanService/InviteToPlan" ;;
    tokuly.plans.v1.PlanService/RemovePlanParticipant) printf '%s\n' "/tokuly.plans.v1.PlanService/RemovePlanParticipant" ;;
    tokuly.plans.v1.PlanService/LeavePlan) printf '%s\n' "/tokuly.plans.v1.PlanService/LeavePlan" ;;
    tokuly.plans.v1.PlanService/SetPlanRole) printf '%s\n' "/tokuly.plans.v1.PlanService/SetPlanRole" ;;
    tokuly.plans.v1.PlanService/RespondToPlan) printf '%s\n' "/tokuly.plans.v1.PlanService/RespondToPlan" ;;
    tokuly.plans.v1.PlanService/AddChecklistItem) printf '%s\n' "/tokuly.plans.v1.PlanService/AddChecklistItem" ;;
    tokuly.plans.v1.PlanService/UpdateChecklistItem) printf '%s\n' "/tokuly.plans.v1.PlanService/UpdateChecklistItem" ;;
    tokuly.plans.v1.PlanService/RemoveChecklistItem) printf '%s\n' "/tokuly.plans.v1.PlanService/RemoveChecklistItem" ;;
    tokuly.plans.v1.PlanService/AddExpense) printf '%s\n' "/tokuly.plans.v1.PlanService/AddExpense" ;;
    tokuly.plans.v1.PlanService/UpdateExpense) printf '%s\n' "/tokuly.plans.v1.PlanService/UpdateExpense" ;;
    tokuly.plans.v1.PlanService/RemoveExpense) printf '%s\n' "/tokuly.plans.v1.PlanService/RemoveExpense" ;;
    tokuly.plans.v1.PlanService/ListExpenses) printf '%s\n' "/tokuly.plans.v1.PlanService/ListExpenses" ;;
    tokuly.plans.v1.PlanService/GetSplit) printf '%s\n' "/tokuly.plans.v1.PlanService/GetSplit" ;;
    tokuly.plans.v1.PlanService/SettleTransfer) printf '%s\n' "/tokuly.plans.v1.PlanService/SettleTransfer" ;;
    tokuly.plans.v1.PlanService/RemoveSettlement) printf '%s\n' "/tokuly.plans.v1.PlanService/RemoveSettlement" ;;
    tokuly.plans.v1.PollService/CreatePoll) printf '%s\n' "/tokuly.plans.v1.PollService/CreatePoll" ;;
    tokuly.plans.v1.PollService/GetPoll) printf '%s\n' "/tokuly.plans.v1.PollService/GetPoll" ;;
    tokuly.plans.v1.PollService/UpdatePoll) printf '%s\n' "/tokuly.plans.v1.PollService/UpdatePoll" ;;
    tokuly.plans.v1.PollService/ListPolls) printf '%s\n' "/tokuly.plans.v1.PollService/ListPolls" ;;
    tokuly.plans.v1.PollService/InviteToPoll) printf '%s\n' "/tokuly.plans.v1.PollService/InviteToPoll" ;;
    tokuly.plans.v1.PollService/AnswerPoll) printf '%s\n' "/tokuly.plans.v1.PollService/AnswerPoll" ;;
    tokuly.plans.v1.PollService/ClosePoll) printf '%s\n' "/tokuly.plans.v1.PollService/ClosePoll" ;;
    tokuly.plans.v1.PollService/ReopenPoll) printf '%s\n' "/tokuly.plans.v1.PollService/ReopenPoll" ;;
    tokuly.plans.v1.PollService/FinalizePoll) printf '%s\n' "/tokuly.plans.v1.PollService/FinalizePoll" ;;
    tokuly.plans.v1.PollService/DeletePoll) printf '%s\n' "/tokuly.plans.v1.PollService/DeletePoll" ;;
    tokuly.plans.v1.PollService/LeavePoll) printf '%s\n' "/tokuly.plans.v1.PollService/LeavePoll" ;;
    tokuly.plans.v1.PollService/RemovePollParticipant) printf '%s\n' "/tokuly.plans.v1.PollService/RemovePollParticipant" ;;
    tokuly.plans.v1.PollService/RemindPollParticipants) printf '%s\n' "/tokuly.plans.v1.PollService/RemindPollParticipants" ;;
    tokuly.quest.v1.BadgeService/ListBadgeCatalog) printf '%s\n' "/tokuly.quest.v1.BadgeService/ListBadgeCatalog" ;;
    tokuly.quest.v1.BadgeService/GetBadge) printf '%s\n' "/tokuly.quest.v1.BadgeService/GetBadge" ;;
    tokuly.quest.v1.BadgeService/ListUserBadges) printf '%s\n' "/tokuly.quest.v1.BadgeService/ListUserBadges" ;;
    tokuly.quest.v1.BadgeService/SetShowcase) printf '%s\n' "/tokuly.quest.v1.BadgeService/SetShowcase" ;;
    tokuly.quest.v1.BadgeService/SetTitle) printf '%s\n' "/tokuly.quest.v1.BadgeService/SetTitle" ;;
    tokuly.quest.v1.LeaderboardService/ListLeaderboards) printf '%s\n' "/tokuly.quest.v1.LeaderboardService/ListLeaderboards" ;;
    tokuly.quest.v1.LeaderboardService/GetLeaderboard) printf '%s\n' "/tokuly.quest.v1.LeaderboardService/GetLeaderboard" ;;
    tokuly.quest.v1.LeaderboardService/GetSeason) printf '%s\n' "/tokuly.quest.v1.LeaderboardService/GetSeason" ;;
    tokuly.quest.v1.LeaderboardService/ListSeasonResults) printf '%s\n' "/tokuly.quest.v1.LeaderboardService/ListSeasonResults" ;;
    tokuly.quest.v1.MissionService/ListMissions) printf '%s\n' "/tokuly.quest.v1.MissionService/ListMissions" ;;
    tokuly.quest.v1.MissionService/ClaimMission) printf '%s\n' "/tokuly.quest.v1.MissionService/ClaimMission" ;;
    tokuly.quest.v1.MissionService/RerollMission) printf '%s\n' "/tokuly.quest.v1.MissionService/RerollMission" ;;
    tokuly.quest.v1.QuestAdminService/AwardBadge) printf '%s\n' "/tokuly.quest.v1.QuestAdminService/AwardBadge" ;;
    tokuly.quest.v1.QuestAdminService/RevokeBadge) printf '%s\n' "/tokuly.quest.v1.QuestAdminService/RevokeBadge" ;;
    tokuly.quest.v1.QuestAdminService/ListBadgeActions) printf '%s\n' "/tokuly.quest.v1.QuestAdminService/ListBadgeActions" ;;
    tokuly.quest.v1.QuestService/GetProgress) printf '%s\n' "/tokuly.quest.v1.QuestService/GetProgress" ;;
    tokuly.quest.v1.QuestService/ListXpHistory) printf '%s\n' "/tokuly.quest.v1.QuestService/ListXpHistory" ;;
    tokuly.quest.v1.QuestService/ListEarningRules) printf '%s\n' "/tokuly.quest.v1.QuestService/ListEarningRules" ;;
    tokuly.quest.v1.QuestService/GetProfile) printf '%s\n' "/tokuly.quest.v1.QuestService/GetProfile" ;;
    tokuly.quest.v1.QuestService/GetPreferences) printf '%s\n' "/tokuly.quest.v1.QuestService/GetPreferences" ;;
    tokuly.quest.v1.QuestService/UpdatePreferences) printf '%s\n' "/tokuly.quest.v1.QuestService/UpdatePreferences" ;;
    tokuly.quest.v1.StreakService/ListStreaks) printf '%s\n' "/tokuly.quest.v1.StreakService/ListStreaks" ;;
    tokuly.quest.v1.StreakService/GetStreak) printf '%s\n' "/tokuly.quest.v1.StreakService/GetStreak" ;;
    tokuly.quest.v1.StreakService/RestoreStreak) printf '%s\n' "/tokuly.quest.v1.StreakService/RestoreStreak" ;;
    tokuly.realtime.v1.RealtimeService/GetEndpoints) printf '%s\n' "/tokuly.realtime.v1.RealtimeService/GetEndpoints" ;;
    tokuly.school.v1.AssignmentService/ListAssignments) printf '%s\n' "/tokuly.school.v1.AssignmentService/ListAssignments" ;;
    tokuly.school.v1.AssignmentService/CreateAssignment) printf '%s\n' "/tokuly.school.v1.AssignmentService/CreateAssignment" ;;
    tokuly.school.v1.AssignmentService/UpdateAssignment) printf '%s\n' "/tokuly.school.v1.AssignmentService/UpdateAssignment" ;;
    tokuly.school.v1.AssignmentService/DeleteAssignment) printf '%s\n' "/tokuly.school.v1.AssignmentService/DeleteAssignment" ;;
    tokuly.school.v1.ExamService/ListExams) printf '%s\n' "/tokuly.school.v1.ExamService/ListExams" ;;
    tokuly.school.v1.ExamService/GetExam) printf '%s\n' "/tokuly.school.v1.ExamService/GetExam" ;;
    tokuly.school.v1.ExamService/CreateExam) printf '%s\n' "/tokuly.school.v1.ExamService/CreateExam" ;;
    tokuly.school.v1.ExamService/UpdateExam) printf '%s\n' "/tokuly.school.v1.ExamService/UpdateExam" ;;
    tokuly.school.v1.ExamService/DeleteExam) printf '%s\n' "/tokuly.school.v1.ExamService/DeleteExam" ;;
    tokuly.school.v1.ExamService/PutExamSubject) printf '%s\n' "/tokuly.school.v1.ExamService/PutExamSubject" ;;
    tokuly.school.v1.ExamService/DeleteExamSubject) printf '%s\n' "/tokuly.school.v1.ExamService/DeleteExamSubject" ;;
    tokuly.school.v1.ExamService/SetExamResult) printf '%s\n' "/tokuly.school.v1.ExamService/SetExamResult" ;;
    tokuly.school.v1.SchoolService/GetSchoolSettings) printf '%s\n' "/tokuly.school.v1.SchoolService/GetSchoolSettings" ;;
    tokuly.school.v1.SchoolService/UpdateSchoolSettings) printf '%s\n' "/tokuly.school.v1.SchoolService/UpdateSchoolSettings" ;;
    tokuly.school.v1.StudyRoomService/CreateStudyRoom) printf '%s\n' "/tokuly.school.v1.StudyRoomService/CreateStudyRoom" ;;
    tokuly.school.v1.StudyRoomService/GetStudyRoom) printf '%s\n' "/tokuly.school.v1.StudyRoomService/GetStudyRoom" ;;
    tokuly.school.v1.StudyRoomService/UpdateStudyRoom) printf '%s\n' "/tokuly.school.v1.StudyRoomService/UpdateStudyRoom" ;;
    tokuly.school.v1.StudyRoomService/CloseStudyRoom) printf '%s\n' "/tokuly.school.v1.StudyRoomService/CloseStudyRoom" ;;
    tokuly.school.v1.StudyRoomService/ListStudyRooms) printf '%s\n' "/tokuly.school.v1.StudyRoomService/ListStudyRooms" ;;
    tokuly.school.v1.StudyRoomService/JoinStudyRoom) printf '%s\n' "/tokuly.school.v1.StudyRoomService/JoinStudyRoom" ;;
    tokuly.school.v1.StudyRoomService/LeaveStudyRoom) printf '%s\n' "/tokuly.school.v1.StudyRoomService/LeaveStudyRoom" ;;
    tokuly.school.v1.StudyRoomService/SetStudyRoomSubject) printf '%s\n' "/tokuly.school.v1.StudyRoomService/SetStudyRoomSubject" ;;
    tokuly.school.v1.StudyRoomService/ControlStudyRoomTimer) printf '%s\n' "/tokuly.school.v1.StudyRoomService/ControlStudyRoomTimer" ;;
    tokuly.school.v1.StudyRoomService/SendStudyRoomReaction) printf '%s\n' "/tokuly.school.v1.StudyRoomService/SendStudyRoomReaction" ;;
    tokuly.school.v1.StudyRoomService/InviteToStudyRoom) printf '%s\n' "/tokuly.school.v1.StudyRoomService/InviteToStudyRoom" ;;
    tokuly.school.v1.StudyRoomService/UninviteFromStudyRoom) printf '%s\n' "/tokuly.school.v1.StudyRoomService/UninviteFromStudyRoom" ;;
    tokuly.school.v1.StudyRoomService/RemoveStudyRoomMember) printf '%s\n' "/tokuly.school.v1.StudyRoomService/RemoveStudyRoomMember" ;;
    tokuly.school.v1.StudyService/StartStudySession) printf '%s\n' "/tokuly.school.v1.StudyService/StartStudySession" ;;
    tokuly.school.v1.StudyService/PauseStudySession) printf '%s\n' "/tokuly.school.v1.StudyService/PauseStudySession" ;;
    tokuly.school.v1.StudyService/ResumeStudySession) printf '%s\n' "/tokuly.school.v1.StudyService/ResumeStudySession" ;;
    tokuly.school.v1.StudyService/StopStudySession) printf '%s\n' "/tokuly.school.v1.StudyService/StopStudySession" ;;
    tokuly.school.v1.StudyService/HeartbeatStudySession) printf '%s\n' "/tokuly.school.v1.StudyService/HeartbeatStudySession" ;;
    tokuly.school.v1.StudyService/SkipStudyPhase) printf '%s\n' "/tokuly.school.v1.StudyService/SkipStudyPhase" ;;
    tokuly.school.v1.StudyService/GetCurrentStudySession) printf '%s\n' "/tokuly.school.v1.StudyService/GetCurrentStudySession" ;;
    tokuly.school.v1.StudyService/LogStudySession) printf '%s\n' "/tokuly.school.v1.StudyService/LogStudySession" ;;
    tokuly.school.v1.StudyService/UpdateStudySession) printf '%s\n' "/tokuly.school.v1.StudyService/UpdateStudySession" ;;
    tokuly.school.v1.StudyService/DeleteStudySession) printf '%s\n' "/tokuly.school.v1.StudyService/DeleteStudySession" ;;
    tokuly.school.v1.StudyService/ListStudySessions) printf '%s\n' "/tokuly.school.v1.StudyService/ListStudySessions" ;;
    tokuly.school.v1.StudyService/GetStudySummary) printf '%s\n' "/tokuly.school.v1.StudyService/GetStudySummary" ;;
    tokuly.school.v1.StudyService/GetStudyProgress) printf '%s\n' "/tokuly.school.v1.StudyService/GetStudyProgress" ;;
    tokuly.school.v1.StudyService/GetStudyHeatmap) printf '%s\n' "/tokuly.school.v1.StudyService/GetStudyHeatmap" ;;
    tokuly.school.v1.StudyService/ListStudyingFriends) printf '%s\n' "/tokuly.school.v1.StudyService/ListStudyingFriends" ;;
    tokuly.school.v1.StudyService/GetStudyRanking) printf '%s\n' "/tokuly.school.v1.StudyService/GetStudyRanking" ;;
    tokuly.school.v1.StudyService/CheerStudy) printf '%s\n' "/tokuly.school.v1.StudyService/CheerStudy" ;;
    tokuly.school.v1.StudyService/ListStudyCheers) printf '%s\n' "/tokuly.school.v1.StudyService/ListStudyCheers" ;;
    tokuly.school.v1.TimetableService/ListLayoutPresets) printf '%s\n' "/tokuly.school.v1.TimetableService/ListLayoutPresets" ;;
    tokuly.school.v1.TimetableService/ListSubjects) printf '%s\n' "/tokuly.school.v1.TimetableService/ListSubjects" ;;
    tokuly.school.v1.TimetableService/CreateSubject) printf '%s\n' "/tokuly.school.v1.TimetableService/CreateSubject" ;;
    tokuly.school.v1.TimetableService/UpdateSubject) printf '%s\n' "/tokuly.school.v1.TimetableService/UpdateSubject" ;;
    tokuly.school.v1.TimetableService/DeleteSubject) printf '%s\n' "/tokuly.school.v1.TimetableService/DeleteSubject" ;;
    tokuly.school.v1.TimetableService/ListTerms) printf '%s\n' "/tokuly.school.v1.TimetableService/ListTerms" ;;
    tokuly.school.v1.TimetableService/GetTerm) printf '%s\n' "/tokuly.school.v1.TimetableService/GetTerm" ;;
    tokuly.school.v1.TimetableService/CreateTerm) printf '%s\n' "/tokuly.school.v1.TimetableService/CreateTerm" ;;
    tokuly.school.v1.TimetableService/UpdateTerm) printf '%s\n' "/tokuly.school.v1.TimetableService/UpdateTerm" ;;
    tokuly.school.v1.TimetableService/DeleteTerm) printf '%s\n' "/tokuly.school.v1.TimetableService/DeleteTerm" ;;
    tokuly.school.v1.TimetableService/PutTimetableEntries) printf '%s\n' "/tokuly.school.v1.TimetableService/PutTimetableEntries" ;;
    tokuly.school.v1.TimetableService/DeleteTimetableEntries) printf '%s\n' "/tokuly.school.v1.TimetableService/DeleteTimetableEntries" ;;
    tokuly.school.v1.TimetableService/CreateTimetableChange) printf '%s\n' "/tokuly.school.v1.TimetableService/CreateTimetableChange" ;;
    tokuly.school.v1.TimetableService/DeleteTimetableChange) printf '%s\n' "/tokuly.school.v1.TimetableService/DeleteTimetableChange" ;;
    tokuly.school.v1.TimetableService/CreateDayOverride) printf '%s\n' "/tokuly.school.v1.TimetableService/CreateDayOverride" ;;
    tokuly.school.v1.TimetableService/DeleteDayOverride) printf '%s\n' "/tokuly.school.v1.TimetableService/DeleteDayOverride" ;;
    tokuly.school.v1.TimetableService/GetDay) printf '%s\n' "/tokuly.school.v1.TimetableService/GetDay" ;;
    tokuly.school.v1.TimetableService/ListDays) printf '%s\n' "/tokuly.school.v1.TimetableService/ListDays" ;;
    tokuly.school.v1.TimetableService/GetNow) printf '%s\n' "/tokuly.school.v1.TimetableService/GetNow" ;;
    tokuly.school.v1.TimetableService/ListFriendTimetables) printf '%s\n' "/tokuly.school.v1.TimetableService/ListFriendTimetables" ;;
    tokuly.school.v1.TimetableService/GetFriendTimetable) printf '%s\n' "/tokuly.school.v1.TimetableService/GetFriendTimetable" ;;
    tokuly.school.v1.TimetableService/CopyFriendTimetable) printf '%s\n' "/tokuly.school.v1.TimetableService/CopyFriendTimetable" ;;
    tokuly.school.v1.TimetableService/FindCommonFreePeriods) printf '%s\n' "/tokuly.school.v1.TimetableService/FindCommonFreePeriods" ;;
    tokuly.search.v1.SearchAdminService/GetIndexStats) printf '%s\n' "/tokuly.search.v1.SearchAdminService/GetIndexStats" ;;
    tokuly.search.v1.SearchAdminService/Reindex) printf '%s\n' "/tokuly.search.v1.SearchAdminService/Reindex" ;;
    tokuly.search.v1.SearchAdminService/DeleteDocument) printf '%s\n' "/tokuly.search.v1.SearchAdminService/DeleteDocument" ;;
    tokuly.search.v1.SearchAdminService/ListBlockedTerms) printf '%s\n' "/tokuly.search.v1.SearchAdminService/ListBlockedTerms" ;;
    tokuly.search.v1.SearchAdminService/AddBlockedTerm) printf '%s\n' "/tokuly.search.v1.SearchAdminService/AddBlockedTerm" ;;
    tokuly.search.v1.SearchAdminService/RemoveBlockedTerm) printf '%s\n' "/tokuly.search.v1.SearchAdminService/RemoveBlockedTerm" ;;
    tokuly.search.v1.SearchAdminService/ListSynonymGroups) printf '%s\n' "/tokuly.search.v1.SearchAdminService/ListSynonymGroups" ;;
    tokuly.search.v1.SearchAdminService/SaveSynonymGroup) printf '%s\n' "/tokuly.search.v1.SearchAdminService/SaveSynonymGroup" ;;
    tokuly.search.v1.SearchAdminService/DeleteSynonymGroup) printf '%s\n' "/tokuly.search.v1.SearchAdminService/DeleteSynonymGroup" ;;
    tokuly.search.v1.SearchService/Search) printf '%s\n' "/tokuly.search.v1.SearchService/Search" ;;
    tokuly.search.v1.SearchService/Suggest) printf '%s\n' "/tokuly.search.v1.SearchService/Suggest" ;;
    tokuly.search.v1.SearchService/GetTrending) printf '%s\n' "/tokuly.search.v1.SearchService/GetTrending" ;;
    tokuly.search.v1.SearchService/ListRecentSearches) printf '%s\n' "/tokuly.search.v1.SearchService/ListRecentSearches" ;;
    tokuly.search.v1.SearchService/DeleteRecentSearch) printf '%s\n' "/tokuly.search.v1.SearchService/DeleteRecentSearch" ;;
    tokuly.search.v1.SearchService/ClearRecentSearches) printf '%s\n' "/tokuly.search.v1.SearchService/ClearRecentSearches" ;;
    tokuly.search.v1.SearchService/SetHistoryPaused) printf '%s\n' "/tokuly.search.v1.SearchService/SetHistoryPaused" ;;
    tokuly.shorts.v1.ShortAnalyticsService/GetShortAnalytics) printf '%s\n' "/tokuly.shorts.v1.ShortAnalyticsService/GetShortAnalytics" ;;
    tokuly.shorts.v1.ShortAnalyticsService/GetChannelShortsAnalytics) printf '%s\n' "/tokuly.shorts.v1.ShortAnalyticsService/GetChannelShortsAnalytics" ;;
    tokuly.shorts.v1.ShortDiscoveryService/ListChannelShorts) printf '%s\n' "/tokuly.shorts.v1.ShortDiscoveryService/ListChannelShorts" ;;
    tokuly.shorts.v1.ShortDiscoveryService/ListUserShorts) printf '%s\n' "/tokuly.shorts.v1.ShortDiscoveryService/ListUserShorts" ;;
    tokuly.shorts.v1.ShortDiscoveryService/GetHashtag) printf '%s\n' "/tokuly.shorts.v1.ShortDiscoveryService/GetHashtag" ;;
    tokuly.shorts.v1.ShortDiscoveryService/ListHashtagShorts) printf '%s\n' "/tokuly.shorts.v1.ShortDiscoveryService/ListHashtagShorts" ;;
    tokuly.shorts.v1.ShortDiscoveryService/ListTrendingHashtags) printf '%s\n' "/tokuly.shorts.v1.ShortDiscoveryService/ListTrendingHashtags" ;;
    tokuly.shorts.v1.ShortDiscoveryService/SuggestHashtags) printf '%s\n' "/tokuly.shorts.v1.ShortDiscoveryService/SuggestHashtags" ;;
    tokuly.shorts.v1.ShortDiscoveryService/GetSound) printf '%s\n' "/tokuly.shorts.v1.ShortDiscoveryService/GetSound" ;;
    tokuly.shorts.v1.ShortDiscoveryService/ListSoundShorts) printf '%s\n' "/tokuly.shorts.v1.ShortDiscoveryService/ListSoundShorts" ;;
    tokuly.shorts.v1.ShortDiscoveryService/SuggestSounds) printf '%s\n' "/tokuly.shorts.v1.ShortDiscoveryService/SuggestSounds" ;;
    tokuly.shorts.v1.ShortFeedService/GetForYouFeed) printf '%s\n' "/tokuly.shorts.v1.ShortFeedService/GetForYouFeed" ;;
    tokuly.shorts.v1.ShortFeedService/GetFollowingFeed) printf '%s\n' "/tokuly.shorts.v1.ShortFeedService/GetFollowingFeed" ;;
    tokuly.shorts.v1.ShortFeedService/GetFriendsFeed) printf '%s\n' "/tokuly.shorts.v1.ShortFeedService/GetFriendsFeed" ;;
    tokuly.shorts.v1.ShortFeedService/ReportPlayback) printf '%s\n' "/tokuly.shorts.v1.ShortFeedService/ReportPlayback" ;;
    tokuly.shorts.v1.ShortFeedService/MarkNotInterested) printf '%s\n' "/tokuly.shorts.v1.ShortFeedService/MarkNotInterested" ;;
    tokuly.shorts.v1.ShortFeedService/UndoNotInterested) printf '%s\n' "/tokuly.shorts.v1.ShortFeedService/UndoNotInterested" ;;
    tokuly.shorts.v1.ShortService/CreateShort) printf '%s\n' "/tokuly.shorts.v1.ShortService/CreateShort" ;;
    tokuly.shorts.v1.ShortService/UpdateShort) printf '%s\n' "/tokuly.shorts.v1.ShortService/UpdateShort" ;;
    tokuly.shorts.v1.ShortService/DeleteShort) printf '%s\n' "/tokuly.shorts.v1.ShortService/DeleteShort" ;;
    tokuly.shorts.v1.ShortService/GetShort) printf '%s\n' "/tokuly.shorts.v1.ShortService/GetShort" ;;
    tokuly.shorts.v1.ShortService/BatchGetShorts) printf '%s\n' "/tokuly.shorts.v1.ShortService/BatchGetShorts" ;;
    tokuly.shorts.v1.ShortService/ListMyShorts) printf '%s\n' "/tokuly.shorts.v1.ShortService/ListMyShorts" ;;
    tokuly.shorts.v1.ShortService/PinShort) printf '%s\n' "/tokuly.shorts.v1.ShortService/PinShort" ;;
    tokuly.shorts.v1.ShortService/UnpinShort) printf '%s\n' "/tokuly.shorts.v1.ShortService/UnpinShort" ;;
    tokuly.shorts.v1.ShortService/SaveShort) printf '%s\n' "/tokuly.shorts.v1.ShortService/SaveShort" ;;
    tokuly.shorts.v1.ShortService/UnsaveShort) printf '%s\n' "/tokuly.shorts.v1.ShortService/UnsaveShort" ;;
    tokuly.shorts.v1.ShortService/ListSavedShorts) printf '%s\n' "/tokuly.shorts.v1.ShortService/ListSavedShorts" ;;
    tokuly.shorts.v1.ShortService/ListLikedShorts) printf '%s\n' "/tokuly.shorts.v1.ShortService/ListLikedShorts" ;;
    tokuly.shorts.v1.ShortService/ShareShort) printf '%s\n' "/tokuly.shorts.v1.ShortService/ShareShort" ;;
    tokuly.shorts.v1.ShortService/ListRemixes) printf '%s\n' "/tokuly.shorts.v1.ShortService/ListRemixes" ;;
    tokuly.social.v1.CircleService/ListCircles) printf '%s\n' "/tokuly.social.v1.CircleService/ListCircles" ;;
    tokuly.social.v1.CircleService/GetCircle) printf '%s\n' "/tokuly.social.v1.CircleService/GetCircle" ;;
    tokuly.social.v1.CircleService/CreateCircle) printf '%s\n' "/tokuly.social.v1.CircleService/CreateCircle" ;;
    tokuly.social.v1.CircleService/UpdateCircle) printf '%s\n' "/tokuly.social.v1.CircleService/UpdateCircle" ;;
    tokuly.social.v1.CircleService/DeleteCircle) printf '%s\n' "/tokuly.social.v1.CircleService/DeleteCircle" ;;
    tokuly.social.v1.CircleService/ReorderCircles) printf '%s\n' "/tokuly.social.v1.CircleService/ReorderCircles" ;;
    tokuly.social.v1.CircleService/AddCircleMembers) printf '%s\n' "/tokuly.social.v1.CircleService/AddCircleMembers" ;;
    tokuly.social.v1.CircleService/RemoveCircleMembers) printf '%s\n' "/tokuly.social.v1.CircleService/RemoveCircleMembers" ;;
    tokuly.social.v1.CircleService/ListCircleMembers) printf '%s\n' "/tokuly.social.v1.CircleService/ListCircleMembers" ;;
    tokuly.social.v1.CircleService/ListCircleCandidates) printf '%s\n' "/tokuly.social.v1.CircleService/ListCircleCandidates" ;;
    tokuly.social.v1.FollowService/Follow) printf '%s\n' "/tokuly.social.v1.FollowService/Follow" ;;
    tokuly.social.v1.FollowService/Unfollow) printf '%s\n' "/tokuly.social.v1.FollowService/Unfollow" ;;
    tokuly.social.v1.FollowService/RemoveFollower) printf '%s\n' "/tokuly.social.v1.FollowService/RemoveFollower" ;;
    tokuly.social.v1.FollowService/ListFollowRequests) printf '%s\n' "/tokuly.social.v1.FollowService/ListFollowRequests" ;;
    tokuly.social.v1.FollowService/RespondFollowRequest) printf '%s\n' "/tokuly.social.v1.FollowService/RespondFollowRequest" ;;
    tokuly.social.v1.FollowService/CancelFollowRequest) printf '%s\n' "/tokuly.social.v1.FollowService/CancelFollowRequest" ;;
    tokuly.social.v1.FollowService/ListFollows) printf '%s\n' "/tokuly.social.v1.FollowService/ListFollows" ;;
    tokuly.social.v1.FollowService/GetFollowSummary) printf '%s\n' "/tokuly.social.v1.FollowService/GetFollowSummary" ;;
    tokuly.social.v1.FollowService/UpdateFollowPrefs) printf '%s\n' "/tokuly.social.v1.FollowService/UpdateFollowPrefs" ;;
    tokuly.social.v1.FollowService/GetFollowSettings) printf '%s\n' "/tokuly.social.v1.FollowService/GetFollowSettings" ;;
    tokuly.social.v1.FollowService/UpdateFollowSettings) printf '%s\n' "/tokuly.social.v1.FollowService/UpdateFollowSettings" ;;
    tokuly.social.v1.FollowService/ListFollowSuggestions) printf '%s\n' "/tokuly.social.v1.FollowService/ListFollowSuggestions" ;;
    tokuly.social.v1.FollowService/DismissFollowSuggestion) printf '%s\n' "/tokuly.social.v1.FollowService/DismissFollowSuggestion" ;;
    tokuly.social.v1.FriendService/SendFriendRequest) printf '%s\n' "/tokuly.social.v1.FriendService/SendFriendRequest" ;;
    tokuly.social.v1.FriendService/CancelFriendRequest) printf '%s\n' "/tokuly.social.v1.FriendService/CancelFriendRequest" ;;
    tokuly.social.v1.FriendService/RespondFriendRequest) printf '%s\n' "/tokuly.social.v1.FriendService/RespondFriendRequest" ;;
    tokuly.social.v1.FriendService/ListFriendRequests) printf '%s\n' "/tokuly.social.v1.FriendService/ListFriendRequests" ;;
    tokuly.social.v1.FriendService/ListFriends) printf '%s\n' "/tokuly.social.v1.FriendService/ListFriends" ;;
    tokuly.social.v1.FriendService/RemoveFriend) printf '%s\n' "/tokuly.social.v1.FriendService/RemoveFriend" ;;
    tokuly.social.v1.FriendService/GetFriendship) printf '%s\n' "/tokuly.social.v1.FriendService/GetFriendship" ;;
    tokuly.social.v1.FriendService/UpdateFriendPrefs) printf '%s\n' "/tokuly.social.v1.FriendService/UpdateFriendPrefs" ;;
    tokuly.social.v1.FriendService/ListBestFriends) printf '%s\n' "/tokuly.social.v1.FriendService/ListBestFriends" ;;
    tokuly.social.v1.FriendService/ListSuggestions) printf '%s\n' "/tokuly.social.v1.FriendService/ListSuggestions" ;;
    tokuly.social.v1.FriendService/DismissSuggestion) printf '%s\n' "/tokuly.social.v1.FriendService/DismissSuggestion" ;;
    tokuly.social.v1.FriendService/MatchContacts) printf '%s\n' "/tokuly.social.v1.FriendService/MatchContacts" ;;
    tokuly.social.v1.FriendService/BlockUser) printf '%s\n' "/tokuly.social.v1.FriendService/BlockUser" ;;
    tokuly.social.v1.FriendService/UnblockUser) printf '%s\n' "/tokuly.social.v1.FriendService/UnblockUser" ;;
    tokuly.social.v1.FriendService/ListBlockedUsers) printf '%s\n' "/tokuly.social.v1.FriendService/ListBlockedUsers" ;;
    tokuly.social.v1.FriendService/GetMyInvite) printf '%s\n' "/tokuly.social.v1.FriendService/GetMyInvite" ;;
    tokuly.social.v1.FriendService/ResetMyInvite) printf '%s\n' "/tokuly.social.v1.FriendService/ResetMyInvite" ;;
    tokuly.social.v1.FriendService/ResolveInvite) printf '%s\n' "/tokuly.social.v1.FriendService/ResolveInvite" ;;
    tokuly.social.v1.FriendService/ListIntros) printf '%s\n' "/tokuly.social.v1.FriendService/ListIntros" ;;
    tokuly.social.v1.FriendService/DiscoverNearby) printf '%s\n' "/tokuly.social.v1.FriendService/DiscoverNearby" ;;
    tokuly.social.v1.InteractionService/Bump) printf '%s\n' "/tokuly.social.v1.InteractionService/Bump" ;;
    tokuly.social.v1.InteractionService/ListBumps) printf '%s\n' "/tokuly.social.v1.InteractionService/ListBumps" ;;
    tokuly.social.v1.InteractionService/Buzz) printf '%s\n' "/tokuly.social.v1.InteractionService/Buzz" ;;
    tokuly.social.v1.InteractionService/Knock) printf '%s\n' "/tokuly.social.v1.InteractionService/Knock" ;;
    tokuly.social.v1.InteractionService/SendMapReaction) printf '%s\n' "/tokuly.social.v1.InteractionService/SendMapReaction" ;;
    tokuly.social.v1.InteractionService/ListPendingMapReactions) printf '%s\n' "/tokuly.social.v1.InteractionService/ListPendingMapReactions" ;;
    tokuly.social.v1.InteractionService/AckMapReactions) printf '%s\n' "/tokuly.social.v1.InteractionService/AckMapReactions" ;;
    tokuly.social.v1.InteractionService/RecordMapView) printf '%s\n' "/tokuly.social.v1.InteractionService/RecordMapView" ;;
    tokuly.social.v1.InteractionService/GetMapViews) printf '%s\n' "/tokuly.social.v1.InteractionService/GetMapViews" ;;
    tokuly.spaces.v1.HangoutService/CreateHangout) printf '%s\n' "/tokuly.spaces.v1.HangoutService/CreateHangout" ;;
    tokuly.spaces.v1.HangoutService/UpdateHangout) printf '%s\n' "/tokuly.spaces.v1.HangoutService/UpdateHangout" ;;
    tokuly.spaces.v1.HangoutService/DeleteHangout) printf '%s\n' "/tokuly.spaces.v1.HangoutService/DeleteHangout" ;;
    tokuly.spaces.v1.HangoutService/GetHangout) printf '%s\n' "/tokuly.spaces.v1.HangoutService/GetHangout" ;;
    tokuly.spaces.v1.HangoutService/ListHangouts) printf '%s\n' "/tokuly.spaces.v1.HangoutService/ListHangouts" ;;
    tokuly.spaces.v1.HangoutService/InviteToHangout) printf '%s\n' "/tokuly.spaces.v1.HangoutService/InviteToHangout" ;;
    tokuly.spaces.v1.HangoutService/RespondToHangoutInvite) printf '%s\n' "/tokuly.spaces.v1.HangoutService/RespondToHangoutInvite" ;;
    tokuly.spaces.v1.HangoutService/RemoveHangoutMember) printf '%s\n' "/tokuly.spaces.v1.HangoutService/RemoveHangoutMember" ;;
    tokuly.spaces.v1.HangoutService/QuitHangout) printf '%s\n' "/tokuly.spaces.v1.HangoutService/QuitHangout" ;;
    tokuly.spaces.v1.HangoutService/TransferHangout) printf '%s\n' "/tokuly.spaces.v1.HangoutService/TransferHangout" ;;
    tokuly.spaces.v1.HangoutService/SetHangoutMuted) printf '%s\n' "/tokuly.spaces.v1.HangoutService/SetHangoutMuted" ;;
    tokuly.spaces.v1.HangoutService/JoinHangout) printf '%s\n' "/tokuly.spaces.v1.HangoutService/JoinHangout" ;;
    tokuly.spaces.v1.HangoutService/LeaveHangout) printf '%s\n' "/tokuly.spaces.v1.HangoutService/LeaveHangout" ;;
    tokuly.spaces.v1.SpaceService/GetSpacesConfig) printf '%s\n' "/tokuly.spaces.v1.SpaceService/GetSpacesConfig" ;;
    tokuly.spaces.v1.SpaceService/CreateSpace) printf '%s\n' "/tokuly.spaces.v1.SpaceService/CreateSpace" ;;
    tokuly.spaces.v1.SpaceService/UpdateSpace) printf '%s\n' "/tokuly.spaces.v1.SpaceService/UpdateSpace" ;;
    tokuly.spaces.v1.SpaceService/StartSpace) printf '%s\n' "/tokuly.spaces.v1.SpaceService/StartSpace" ;;
    tokuly.spaces.v1.SpaceService/CancelSpace) printf '%s\n' "/tokuly.spaces.v1.SpaceService/CancelSpace" ;;
    tokuly.spaces.v1.SpaceService/EndSpace) printf '%s\n' "/tokuly.spaces.v1.SpaceService/EndSpace" ;;
    tokuly.spaces.v1.SpaceService/DeleteSpace) printf '%s\n' "/tokuly.spaces.v1.SpaceService/DeleteSpace" ;;
    tokuly.spaces.v1.SpaceService/GetSpace) printf '%s\n' "/tokuly.spaces.v1.SpaceService/GetSpace" ;;
    tokuly.spaces.v1.SpaceService/JoinSpace) printf '%s\n' "/tokuly.spaces.v1.SpaceService/JoinSpace" ;;
    tokuly.spaces.v1.SpaceService/LeaveSpace) printf '%s\n' "/tokuly.spaces.v1.SpaceService/LeaveSpace" ;;
    tokuly.spaces.v1.SpaceService/ListParticipants) printf '%s\n' "/tokuly.spaces.v1.SpaceService/ListParticipants" ;;
    tokuly.spaces.v1.SpaceService/SetHandRaised) printf '%s\n' "/tokuly.spaces.v1.SpaceService/SetHandRaised" ;;
    tokuly.spaces.v1.SpaceService/InviteToStage) printf '%s\n' "/tokuly.spaces.v1.SpaceService/InviteToStage" ;;
    tokuly.spaces.v1.SpaceService/RespondToStageInvite) printf '%s\n' "/tokuly.spaces.v1.SpaceService/RespondToStageInvite" ;;
    tokuly.spaces.v1.SpaceService/MoveToAudience) printf '%s\n' "/tokuly.spaces.v1.SpaceService/MoveToAudience" ;;
    tokuly.spaces.v1.SpaceService/SetCohost) printf '%s\n' "/tokuly.spaces.v1.SpaceService/SetCohost" ;;
    tokuly.spaces.v1.SpaceService/TransferHost) printf '%s\n' "/tokuly.spaces.v1.SpaceService/TransferHost" ;;
    tokuly.spaces.v1.SpaceService/MuteSpeaker) printf '%s\n' "/tokuly.spaces.v1.SpaceService/MuteSpeaker" ;;
    tokuly.spaces.v1.SpaceService/RemoveParticipant) printf '%s\n' "/tokuly.spaces.v1.SpaceService/RemoveParticipant" ;;
    tokuly.spaces.v1.SpaceService/UnbanUser) printf '%s\n' "/tokuly.spaces.v1.SpaceService/UnbanUser" ;;
    tokuly.spaces.v1.SpaceService/ListBans) printf '%s\n' "/tokuly.spaces.v1.SpaceService/ListBans" ;;
    tokuly.spaces.v1.SpaceService/SendReaction) printf '%s\n' "/tokuly.spaces.v1.SpaceService/SendReaction" ;;
    tokuly.spaces.v1.SpaceService/SetPin) printf '%s\n' "/tokuly.spaces.v1.SpaceService/SetPin" ;;
    tokuly.spaces.v1.SpaceService/InviteToSpace) printf '%s\n' "/tokuly.spaces.v1.SpaceService/InviteToSpace" ;;
    tokuly.spaces.v1.SpaceService/RevokeSpaceInvite) printf '%s\n' "/tokuly.spaces.v1.SpaceService/RevokeSpaceInvite" ;;
    tokuly.spaces.v1.SpaceService/ListSpaceInvites) printf '%s\n' "/tokuly.spaces.v1.SpaceService/ListSpaceInvites" ;;
    tokuly.spaces.v1.SpaceService/SetReminder) printf '%s\n' "/tokuly.spaces.v1.SpaceService/SetReminder" ;;
    tokuly.spaces.v1.SpaceService/ListLiveSpaces) printf '%s\n' "/tokuly.spaces.v1.SpaceService/ListLiveSpaces" ;;
    tokuly.spaces.v1.SpaceService/ListUpcomingSpaces) printf '%s\n' "/tokuly.spaces.v1.SpaceService/ListUpcomingSpaces" ;;
    tokuly.spaces.v1.SpaceService/ListMySpaces) printf '%s\n' "/tokuly.spaces.v1.SpaceService/ListMySpaces" ;;
    tokuly.spaces.v1.SpaceService/ListPopularTags) printf '%s\n' "/tokuly.spaces.v1.SpaceService/ListPopularTags" ;;
    tokuly.spaces.v1.SpaceService/ListFriendsInRooms) printf '%s\n' "/tokuly.spaces.v1.SpaceService/ListFriendsInRooms" ;;
    tokuly.stamp.v1.StampLibraryService/GetLibrary) printf '%s\n' "/tokuly.stamp.v1.StampLibraryService/GetLibrary" ;;
    tokuly.stamp.v1.StampLibraryService/ListInstalledPacks) printf '%s\n' "/tokuly.stamp.v1.StampLibraryService/ListInstalledPacks" ;;
    tokuly.stamp.v1.StampLibraryService/InstallPack) printf '%s\n' "/tokuly.stamp.v1.StampLibraryService/InstallPack" ;;
    tokuly.stamp.v1.StampLibraryService/UninstallPack) printf '%s\n' "/tokuly.stamp.v1.StampLibraryService/UninstallPack" ;;
    tokuly.stamp.v1.StampLibraryService/ReorderInstalledPacks) printf '%s\n' "/tokuly.stamp.v1.StampLibraryService/ReorderInstalledPacks" ;;
    tokuly.stamp.v1.StampLibraryService/PurchasePack) printf '%s\n' "/tokuly.stamp.v1.StampLibraryService/PurchasePack" ;;
    tokuly.stamp.v1.StampLibraryService/ListPurchasedPacks) printf '%s\n' "/tokuly.stamp.v1.StampLibraryService/ListPurchasedPacks" ;;
    tokuly.stamp.v1.StampLibraryService/ListFavoriteStamps) printf '%s\n' "/tokuly.stamp.v1.StampLibraryService/ListFavoriteStamps" ;;
    tokuly.stamp.v1.StampLibraryService/FavoriteStamp) printf '%s\n' "/tokuly.stamp.v1.StampLibraryService/FavoriteStamp" ;;
    tokuly.stamp.v1.StampLibraryService/UnfavoriteStamp) printf '%s\n' "/tokuly.stamp.v1.StampLibraryService/UnfavoriteStamp" ;;
    tokuly.stamp.v1.StampLibraryService/ListRecentStamps) printf '%s\n' "/tokuly.stamp.v1.StampLibraryService/ListRecentStamps" ;;
    tokuly.stamp.v1.StampLibraryService/ClearRecentStamps) printf '%s\n' "/tokuly.stamp.v1.StampLibraryService/ClearRecentStamps" ;;
    tokuly.stamp.v1.StampLibraryService/SaveStamp) printf '%s\n' "/tokuly.stamp.v1.StampLibraryService/SaveStamp" ;;
    tokuly.stamp.v1.StampLibraryService/CutOutSubject) printf '%s\n' "/tokuly.stamp.v1.StampLibraryService/CutOutSubject" ;;
    tokuly.stamp.v1.StampLibraryService/CreatePersonalStamp) printf '%s\n' "/tokuly.stamp.v1.StampLibraryService/CreatePersonalStamp" ;;
    tokuly.stamp.v1.StampLibraryService/ListPersonalStamps) printf '%s\n' "/tokuly.stamp.v1.StampLibraryService/ListPersonalStamps" ;;
    tokuly.stamp.v1.StampLibraryService/UpdatePersonalStamp) printf '%s\n' "/tokuly.stamp.v1.StampLibraryService/UpdatePersonalStamp" ;;
    tokuly.stamp.v1.StampLibraryService/DeletePersonalStamp) printf '%s\n' "/tokuly.stamp.v1.StampLibraryService/DeletePersonalStamp" ;;
    tokuly.stamp.v1.StampLibraryService/ReorderPersonalStamps) printf '%s\n' "/tokuly.stamp.v1.StampLibraryService/ReorderPersonalStamps" ;;
    tokuly.stamp.v1.StampLibraryService/SearchLibraryStamps) printf '%s\n' "/tokuly.stamp.v1.StampLibraryService/SearchLibraryStamps" ;;
    tokuly.stamp.v1.StampLibraryService/ListUsageLog) printf '%s\n' "/tokuly.stamp.v1.StampLibraryService/ListUsageLog" ;;
    tokuly.stamp.v1.StampReviewService/ListReviewQueue) printf '%s\n' "/tokuly.stamp.v1.StampReviewService/ListReviewQueue" ;;
    tokuly.stamp.v1.StampReviewService/ApprovePack) printf '%s\n' "/tokuly.stamp.v1.StampReviewService/ApprovePack" ;;
    tokuly.stamp.v1.StampReviewService/RejectPack) printf '%s\n' "/tokuly.stamp.v1.StampReviewService/RejectPack" ;;
    tokuly.stamp.v1.StampReviewService/SetCreatorTrusted) printf '%s\n' "/tokuly.stamp.v1.StampReviewService/SetCreatorTrusted" ;;
    tokuly.stamp.v1.StampReviewService/GetCreatorTrusted) printf '%s\n' "/tokuly.stamp.v1.StampReviewService/GetCreatorTrusted" ;;
    tokuly.stamp.v1.StampReviewService/SetPackFeatured) printf '%s\n' "/tokuly.stamp.v1.StampReviewService/SetPackFeatured" ;;
    tokuly.stamp.v1.StampStoreService/GetStoreHome) printf '%s\n' "/tokuly.stamp.v1.StampStoreService/GetStoreHome" ;;
    tokuly.stamp.v1.StampStoreService/ListStorePacks) printf '%s\n' "/tokuly.stamp.v1.StampStoreService/ListStorePacks" ;;
    tokuly.stamp.v1.StampStoreService/SearchPacks) printf '%s\n' "/tokuly.stamp.v1.StampStoreService/SearchPacks" ;;
    tokuly.stamp.v1.StampStoreService/ListPopularTags) printf '%s\n' "/tokuly.stamp.v1.StampStoreService/ListPopularTags" ;;
    tokuly.stamp.v1.StampStoreService/ListCreatorPacks) printf '%s\n' "/tokuly.stamp.v1.StampStoreService/ListCreatorPacks" ;;
    tokuly.stamp.v1.StampStoreService/GetPack) printf '%s\n' "/tokuly.stamp.v1.StampStoreService/GetPack" ;;
    tokuly.stamp.v1.StampStoreService/GetStamp) printf '%s\n' "/tokuly.stamp.v1.StampStoreService/GetStamp" ;;
    tokuly.stamp.v1.StampStudioService/GetCreatorProfile) printf '%s\n' "/tokuly.stamp.v1.StampStudioService/GetCreatorProfile" ;;
    tokuly.stamp.v1.StampStudioService/ListMyPacks) printf '%s\n' "/tokuly.stamp.v1.StampStudioService/ListMyPacks" ;;
    tokuly.stamp.v1.StampStudioService/CreatePack) printf '%s\n' "/tokuly.stamp.v1.StampStudioService/CreatePack" ;;
    tokuly.stamp.v1.StampStudioService/UpdatePack) printf '%s\n' "/tokuly.stamp.v1.StampStudioService/UpdatePack" ;;
    tokuly.stamp.v1.StampStudioService/DeletePack) printf '%s\n' "/tokuly.stamp.v1.StampStudioService/DeletePack" ;;
    tokuly.stamp.v1.StampStudioService/AddStamps) printf '%s\n' "/tokuly.stamp.v1.StampStudioService/AddStamps" ;;
    tokuly.stamp.v1.StampStudioService/UpdateStamp) printf '%s\n' "/tokuly.stamp.v1.StampStudioService/UpdateStamp" ;;
    tokuly.stamp.v1.StampStudioService/RemoveStamp) printf '%s\n' "/tokuly.stamp.v1.StampStudioService/RemoveStamp" ;;
    tokuly.stamp.v1.StampStudioService/ReorderStamps) printf '%s\n' "/tokuly.stamp.v1.StampStudioService/ReorderStamps" ;;
    tokuly.stamp.v1.StampStudioService/SubmitPack) printf '%s\n' "/tokuly.stamp.v1.StampStudioService/SubmitPack" ;;
    tokuly.stamp.v1.StampStudioService/UnpublishPack) printf '%s\n' "/tokuly.stamp.v1.StampStudioService/UnpublishPack" ;;
    tokuly.stamp.v1.StampStudioService/GetPackStats) printf '%s\n' "/tokuly.stamp.v1.StampStudioService/GetPackStats" ;;
    tokuly.video.v1.ChannelService/CreateChannel) printf '%s\n' "/tokuly.video.v1.ChannelService/CreateChannel" ;;
    tokuly.video.v1.ChannelService/UpdateChannel) printf '%s\n' "/tokuly.video.v1.ChannelService/UpdateChannel" ;;
    tokuly.video.v1.ChannelService/DeleteChannel) printf '%s\n' "/tokuly.video.v1.ChannelService/DeleteChannel" ;;
    tokuly.video.v1.ChannelService/ListMyChannels) printf '%s\n' "/tokuly.video.v1.ChannelService/ListMyChannels" ;;
    tokuly.video.v1.ChannelService/SetDefaultChannel) printf '%s\n' "/tokuly.video.v1.ChannelService/SetDefaultChannel" ;;
    tokuly.video.v1.ChannelService/CheckChannelHandle) printf '%s\n' "/tokuly.video.v1.ChannelService/CheckChannelHandle" ;;
    tokuly.video.v1.ChannelService/GetChannel) printf '%s\n' "/tokuly.video.v1.ChannelService/GetChannel" ;;
    tokuly.video.v1.ChannelService/GetChannelPage) printf '%s\n' "/tokuly.video.v1.ChannelService/GetChannelPage" ;;
    tokuly.video.v1.ChannelService/ListChannelVideos) printf '%s\n' "/tokuly.video.v1.ChannelService/ListChannelVideos" ;;
    tokuly.video.v1.ChannelService/Subscribe) printf '%s\n' "/tokuly.video.v1.ChannelService/Subscribe" ;;
    tokuly.video.v1.ChannelService/Unsubscribe) printf '%s\n' "/tokuly.video.v1.ChannelService/Unsubscribe" ;;
    tokuly.video.v1.ChannelService/ListSubscriptions) printf '%s\n' "/tokuly.video.v1.ChannelService/ListSubscriptions" ;;
    tokuly.video.v1.ChannelService/ListSubscribers) printf '%s\n' "/tokuly.video.v1.ChannelService/ListSubscribers" ;;
    tokuly.video.v1.ChannelService/ListRecommendedChannels) printf '%s\n' "/tokuly.video.v1.ChannelService/ListRecommendedChannels" ;;
    tokuly.video.v1.PlaybackService/StartPlayback) printf '%s\n' "/tokuly.video.v1.PlaybackService/StartPlayback" ;;
    tokuly.video.v1.PlaybackService/ReportPlayback) printf '%s\n' "/tokuly.video.v1.PlaybackService/ReportPlayback" ;;
    tokuly.video.v1.PlaybackService/ListWatchHistory) printf '%s\n' "/tokuly.video.v1.PlaybackService/ListWatchHistory" ;;
    tokuly.video.v1.PlaybackService/RemoveWatchHistoryItem) printf '%s\n' "/tokuly.video.v1.PlaybackService/RemoveWatchHistoryItem" ;;
    tokuly.video.v1.PlaybackService/ClearWatchHistory) printf '%s\n' "/tokuly.video.v1.PlaybackService/ClearWatchHistory" ;;
    tokuly.video.v1.PlaybackService/GetWatchHistorySettings) printf '%s\n' "/tokuly.video.v1.PlaybackService/GetWatchHistorySettings" ;;
    tokuly.video.v1.PlaybackService/SetWatchHistoryPaused) printf '%s\n' "/tokuly.video.v1.PlaybackService/SetWatchHistoryPaused" ;;
    tokuly.video.v1.PlaylistService/CreatePlaylist) printf '%s\n' "/tokuly.video.v1.PlaylistService/CreatePlaylist" ;;
    tokuly.video.v1.PlaylistService/UpdatePlaylist) printf '%s\n' "/tokuly.video.v1.PlaylistService/UpdatePlaylist" ;;
    tokuly.video.v1.PlaylistService/DeletePlaylist) printf '%s\n' "/tokuly.video.v1.PlaylistService/DeletePlaylist" ;;
    tokuly.video.v1.PlaylistService/GetPlaylist) printf '%s\n' "/tokuly.video.v1.PlaylistService/GetPlaylist" ;;
    tokuly.video.v1.PlaylistService/ListMyPlaylists) printf '%s\n' "/tokuly.video.v1.PlaylistService/ListMyPlaylists" ;;
    tokuly.video.v1.PlaylistService/ListChannelPlaylists) printf '%s\n' "/tokuly.video.v1.PlaylistService/ListChannelPlaylists" ;;
    tokuly.video.v1.PlaylistService/ListPlaylistItems) printf '%s\n' "/tokuly.video.v1.PlaylistService/ListPlaylistItems" ;;
    tokuly.video.v1.PlaylistService/AddPlaylistItem) printf '%s\n' "/tokuly.video.v1.PlaylistService/AddPlaylistItem" ;;
    tokuly.video.v1.PlaylistService/RemovePlaylistItem) printf '%s\n' "/tokuly.video.v1.PlaylistService/RemovePlaylistItem" ;;
    tokuly.video.v1.PlaylistService/MovePlaylistItem) printf '%s\n' "/tokuly.video.v1.PlaylistService/MovePlaylistItem" ;;
    tokuly.video.v1.StudioAnalyticsService/GetChannelAnalytics) printf '%s\n' "/tokuly.video.v1.StudioAnalyticsService/GetChannelAnalytics" ;;
    tokuly.video.v1.StudioAnalyticsService/GetVideoAnalytics) printf '%s\n' "/tokuly.video.v1.StudioAnalyticsService/GetVideoAnalytics" ;;
    tokuly.video.v1.StudioAnalyticsService/GetRealtimeAnalytics) printf '%s\n' "/tokuly.video.v1.StudioAnalyticsService/GetRealtimeAnalytics" ;;
    tokuly.video.v1.VideoFeedService/GetHomeFeed) printf '%s\n' "/tokuly.video.v1.VideoFeedService/GetHomeFeed" ;;
    tokuly.video.v1.VideoFeedService/GetSubscriptionsFeed) printf '%s\n' "/tokuly.video.v1.VideoFeedService/GetSubscriptionsFeed" ;;
    tokuly.video.v1.VideoFeedService/ListTrending) printf '%s\n' "/tokuly.video.v1.VideoFeedService/ListTrending" ;;
    tokuly.video.v1.VideoFeedService/ListRelatedVideos) printf '%s\n' "/tokuly.video.v1.VideoFeedService/ListRelatedVideos" ;;
    tokuly.video.v1.VideoFeedService/MarkNotInterested) printf '%s\n' "/tokuly.video.v1.VideoFeedService/MarkNotInterested" ;;
    tokuly.video.v1.VideoFeedService/UndoNotInterested) printf '%s\n' "/tokuly.video.v1.VideoFeedService/UndoNotInterested" ;;
    tokuly.video.v1.VideoService/CreateVideo) printf '%s\n' "/tokuly.video.v1.VideoService/CreateVideo" ;;
    tokuly.video.v1.VideoService/UpdateVideo) printf '%s\n' "/tokuly.video.v1.VideoService/UpdateVideo" ;;
    tokuly.video.v1.VideoService/PublishVideo) printf '%s\n' "/tokuly.video.v1.VideoService/PublishVideo" ;;
    tokuly.video.v1.VideoService/UnpublishVideo) printf '%s\n' "/tokuly.video.v1.VideoService/UnpublishVideo" ;;
    tokuly.video.v1.VideoService/DeleteVideo) printf '%s\n' "/tokuly.video.v1.VideoService/DeleteVideo" ;;
    tokuly.video.v1.VideoService/GetVideo) printf '%s\n' "/tokuly.video.v1.VideoService/GetVideo" ;;
    tokuly.video.v1.VideoService/BatchGetVideos) printf '%s\n' "/tokuly.video.v1.VideoService/BatchGetVideos" ;;
    tokuly.video.v1.VideoService/ListStudioVideos) printf '%s\n' "/tokuly.video.v1.VideoService/ListStudioVideos" ;;
    tokuly.video.v1.VideoService/RateVideo) printf '%s\n' "/tokuly.video.v1.VideoService/RateVideo" ;;
    tokuly.video.v1.VideoService/SuggestGames) printf '%s\n' "/tokuly.video.v1.VideoService/SuggestGames" ;;
    tokuly.video.v1.VideoService/AddSubtitle) printf '%s\n' "/tokuly.video.v1.VideoService/AddSubtitle" ;;
    tokuly.video.v1.VideoService/UpdateSubtitle) printf '%s\n' "/tokuly.video.v1.VideoService/UpdateSubtitle" ;;
    tokuly.video.v1.VideoService/DeleteSubtitle) printf '%s\n' "/tokuly.video.v1.VideoService/DeleteSubtitle" ;;
    tokuly.video.v1.VideoService/ListSubtitles) printf '%s\n' "/tokuly.video.v1.VideoService/ListSubtitles" ;;
    tokuly.video.v1.WatchPartyService/CreateParty) printf '%s\n' "/tokuly.video.v1.WatchPartyService/CreateParty" ;;
    tokuly.video.v1.WatchPartyService/PreviewParty) printf '%s\n' "/tokuly.video.v1.WatchPartyService/PreviewParty" ;;
    tokuly.video.v1.WatchPartyService/JoinParty) printf '%s\n' "/tokuly.video.v1.WatchPartyService/JoinParty" ;;
    tokuly.video.v1.WatchPartyService/GetParty) printf '%s\n' "/tokuly.video.v1.WatchPartyService/GetParty" ;;
    tokuly.video.v1.WatchPartyService/HeartbeatParty) printf '%s\n' "/tokuly.video.v1.WatchPartyService/HeartbeatParty" ;;
    tokuly.video.v1.WatchPartyService/LeaveParty) printf '%s\n' "/tokuly.video.v1.WatchPartyService/LeaveParty" ;;
    tokuly.video.v1.WatchPartyService/SetPartyPlayback) printf '%s\n' "/tokuly.video.v1.WatchPartyService/SetPartyPlayback" ;;
    tokuly.video.v1.WatchPartyService/SetPartyVideo) printf '%s\n' "/tokuly.video.v1.WatchPartyService/SetPartyVideo" ;;
    tokuly.video.v1.WatchPartyService/SetPartyMemberRole) printf '%s\n' "/tokuly.video.v1.WatchPartyService/SetPartyMemberRole" ;;
    tokuly.video.v1.WatchPartyService/RemovePartyMember) printf '%s\n' "/tokuly.video.v1.WatchPartyService/RemovePartyMember" ;;
    tokuly.video.v1.WatchPartyService/UpdateParty) printf '%s\n' "/tokuly.video.v1.WatchPartyService/UpdateParty" ;;
    tokuly.video.v1.WatchPartyService/SendPartyMessage) printf '%s\n' "/tokuly.video.v1.WatchPartyService/SendPartyMessage" ;;
    tokuly.video.v1.WatchPartyService/InviteToParty) printf '%s\n' "/tokuly.video.v1.WatchPartyService/InviteToParty" ;;
    tokuly.video.v1.WatchPartyService/EndParty) printf '%s\n' "/tokuly.video.v1.WatchPartyService/EndParty" ;;
    tokuly.wallet.v1.EarningsService/GetEarningsSummary) printf '%s\n' "/tokuly.wallet.v1.EarningsService/GetEarningsSummary" ;;
    tokuly.wallet.v1.EarningsService/RequestPayout) printf '%s\n' "/tokuly.wallet.v1.EarningsService/RequestPayout" ;;
    tokuly.wallet.v1.EarningsService/CancelPayoutRequest) printf '%s\n' "/tokuly.wallet.v1.EarningsService/CancelPayoutRequest" ;;
    tokuly.wallet.v1.EarningsService/ListPayoutRequests) printf '%s\n' "/tokuly.wallet.v1.EarningsService/ListPayoutRequests" ;;
    tokuly.wallet.v1.WalletAdminService/ListPayoutQueue) printf '%s\n' "/tokuly.wallet.v1.WalletAdminService/ListPayoutQueue" ;;
    tokuly.wallet.v1.WalletAdminService/GetPayoutRequest) printf '%s\n' "/tokuly.wallet.v1.WalletAdminService/GetPayoutRequest" ;;
    tokuly.wallet.v1.WalletAdminService/ApprovePayout) printf '%s\n' "/tokuly.wallet.v1.WalletAdminService/ApprovePayout" ;;
    tokuly.wallet.v1.WalletAdminService/RejectPayout) printf '%s\n' "/tokuly.wallet.v1.WalletAdminService/RejectPayout" ;;
    tokuly.wallet.v1.WalletAdminService/MarkPayoutPaid) printf '%s\n' "/tokuly.wallet.v1.WalletAdminService/MarkPayoutPaid" ;;
    tokuly.wallet.v1.WalletAdminService/GetUserWallet) printf '%s\n' "/tokuly.wallet.v1.WalletAdminService/GetUserWallet" ;;
    tokuly.wallet.v1.WalletAdminService/ListUserLedgerEntries) printf '%s\n' "/tokuly.wallet.v1.WalletAdminService/ListUserLedgerEntries" ;;
    tokuly.wallet.v1.WalletAdminService/AdjustBalance) printf '%s\n' "/tokuly.wallet.v1.WalletAdminService/AdjustBalance" ;;
    tokuly.wallet.v1.WalletAdminService/ListAdjustments) printf '%s\n' "/tokuly.wallet.v1.WalletAdminService/ListAdjustments" ;;
    tokuly.wallet.v1.WalletAdminService/ListAllCoinPackages) printf '%s\n' "/tokuly.wallet.v1.WalletAdminService/ListAllCoinPackages" ;;
    tokuly.wallet.v1.WalletAdminService/SaveCoinPackage) printf '%s\n' "/tokuly.wallet.v1.WalletAdminService/SaveCoinPackage" ;;
    tokuly.wallet.v1.WalletService/GetBalance) printf '%s\n' "/tokuly.wallet.v1.WalletService/GetBalance" ;;
    tokuly.wallet.v1.WalletService/ListLedgerEntries) printf '%s\n' "/tokuly.wallet.v1.WalletService/ListLedgerEntries" ;;
    tokuly.wallet.v1.WalletService/ListCoinPackages) printf '%s\n' "/tokuly.wallet.v1.WalletService/ListCoinPackages" ;;
    tokuly.wallet.v1.WalletService/StartPurchase) printf '%s\n' "/tokuly.wallet.v1.WalletService/StartPurchase" ;;
    tokuly.wallet.v1.WalletService/ConfirmPurchase) printf '%s\n' "/tokuly.wallet.v1.WalletService/ConfirmPurchase" ;;
    tokuly.wallet.v1.WalletService/CancelPurchase) printf '%s\n' "/tokuly.wallet.v1.WalletService/CancelPurchase" ;;
    tokuly.wallet.v1.WalletService/GetPurchase) printf '%s\n' "/tokuly.wallet.v1.WalletService/GetPurchase" ;;
    tokuly.wallet.v1.WalletService/ListPurchases) printf '%s\n' "/tokuly.wallet.v1.WalletService/ListPurchases" ;;
    tokuly.wallet.v1.WalletService/GetDailyBonus) printf '%s\n' "/tokuly.wallet.v1.WalletService/GetDailyBonus" ;;
    tokuly.wallet.v1.WalletService/ClaimDailyBonus) printf '%s\n' "/tokuly.wallet.v1.WalletService/ClaimDailyBonus" ;;
    tokuly.wallet.v1.WalletService/GetSpendingLimit) printf '%s\n' "/tokuly.wallet.v1.WalletService/GetSpendingLimit" ;;
    tokuly.wallet.v1.WalletService/SetSpendingLimit) printf '%s\n' "/tokuly.wallet.v1.WalletService/SetSpendingLimit" ;;
    *) return 1 ;;
  esac
}

tokuly__rpc_kind() {
  case "$1/$2" in
    tokuly.admin.v1.AnnouncementService/ListAnnouncements) printf '%s\n' "unary" ;;
    tokuly.admin.v1.AnnouncementService/GetAnnouncement) printf '%s\n' "unary" ;;
    tokuly.admin.v1.AnnouncementService/ListManagedAnnouncements) printf '%s\n' "unary" ;;
    tokuly.admin.v1.AnnouncementService/GetManagedAnnouncement) printf '%s\n' "unary" ;;
    tokuly.admin.v1.AnnouncementService/CreateAnnouncement) printf '%s\n' "unary" ;;
    tokuly.admin.v1.AnnouncementService/UpdateAnnouncement) printf '%s\n' "unary" ;;
    tokuly.admin.v1.AnnouncementService/PublishAnnouncement) printf '%s\n' "unary" ;;
    tokuly.admin.v1.AnnouncementService/UnpublishAnnouncement) printf '%s\n' "unary" ;;
    tokuly.admin.v1.AnnouncementService/DeleteAnnouncement) printf '%s\n' "unary" ;;
    tokuly.admin.v1.FeatureFlagService/ListFlags) printf '%s\n' "unary" ;;
    tokuly.admin.v1.FeatureFlagService/CreateFlag) printf '%s\n' "unary" ;;
    tokuly.admin.v1.FeatureFlagService/UpdateFlag) printf '%s\n' "unary" ;;
    tokuly.admin.v1.FeatureFlagService/DeleteFlag) printf '%s\n' "unary" ;;
    tokuly.admin.v1.FeatureFlagService/EvaluateFlags) printf '%s\n' "unary" ;;
    tokuly.admin.v1.ModerationService/ListCases) printf '%s\n' "unary" ;;
    tokuly.admin.v1.ModerationService/GetCase) printf '%s\n' "unary" ;;
    tokuly.admin.v1.ModerationService/GetReportedProfile) printf '%s\n' "unary" ;;
    tokuly.admin.v1.ModerationService/ListCaseReports) printf '%s\n' "unary" ;;
    tokuly.admin.v1.ModerationService/AssignCase) printf '%s\n' "unary" ;;
    tokuly.admin.v1.ModerationService/AddCaseNote) printf '%s\n' "unary" ;;
    tokuly.admin.v1.ModerationService/ResolveCase) printf '%s\n' "unary" ;;
    tokuly.admin.v1.ModerationService/ReopenCase) printf '%s\n' "unary" ;;
    tokuly.admin.v1.ModerationService/TakedownContent) printf '%s\n' "unary" ;;
    tokuly.admin.v1.ModerationService/ListModerationActions) printf '%s\n' "unary" ;;
    tokuly.admin.v1.ServerSettingsService/ListServerSettings) printf '%s\n' "unary" ;;
    tokuly.admin.v1.ServerSettingsService/UpdateServerSetting) printf '%s\n' "unary" ;;
    tokuly.admin.v1.ServerSettingsService/ExportServerSettings) printf '%s\n' "unary" ;;
    tokuly.admin.v1.ServerSettingsService/ListServerSettingChanges) printf '%s\n' "unary" ;;
    tokuly.admin.v1.SystemService/GetServerStats) printf '%s\n' "unary" ;;
    tokuly.admin.v1.SystemService/ListAuditLog) printf '%s\n' "unary" ;;
    tokuly.admin.v1.SystemService/ListDeadLetters) printf '%s\n' "unary" ;;
    tokuly.admin.v1.SystemService/RedriveDeadLetters) printf '%s\n' "unary" ;;
    tokuly.admin.v1.UserAdminService/SearchUsers) printf '%s\n' "unary" ;;
    tokuly.admin.v1.UserAdminService/GetUser) printf '%s\n' "unary" ;;
    tokuly.admin.v1.UserAdminService/WarnUser) printf '%s\n' "unary" ;;
    tokuly.admin.v1.UserAdminService/SuspendUser) printf '%s\n' "unary" ;;
    tokuly.admin.v1.UserAdminService/UnsuspendUser) printf '%s\n' "unary" ;;
    tokuly.admin.v1.UserAdminService/SetUserVerified) printf '%s\n' "unary" ;;
    tokuly.admin.v1.UserAdminService/SetUserRoles) printf '%s\n' "unary" ;;
    tokuly.admin.v1.UserAdminService/RevokeUserSessions) printf '%s\n' "unary" ;;
    tokuly.ask.v1.AskModerationService/InspectQuestion) printf '%s\n' "unary" ;;
    tokuly.ask.v1.AskModerationService/InspectPromptResponse) printf '%s\n' "unary" ;;
    tokuly.ask.v1.AskModerationService/InspectFlame) printf '%s\n' "unary" ;;
    tokuly.ask.v1.AskModerationService/ListPollQuestions) printf '%s\n' "unary" ;;
    tokuly.ask.v1.AskModerationService/AddPollQuestion) printf '%s\n' "unary" ;;
    tokuly.ask.v1.AskModerationService/SetPollQuestionEnabled) printf '%s\n' "unary" ;;
    tokuly.ask.v1.ComplimentService/GetRound) printf '%s\n' "unary" ;;
    tokuly.ask.v1.ComplimentService/Vote) printf '%s\n' "unary" ;;
    tokuly.ask.v1.ComplimentService/SkipPoll) printf '%s\n' "unary" ;;
    tokuly.ask.v1.ComplimentService/ShufflePoll) printf '%s\n' "unary" ;;
    tokuly.ask.v1.ComplimentService/ListFlames) printf '%s\n' "unary" ;;
    tokuly.ask.v1.ComplimentService/GetFlameSummary) printf '%s\n' "unary" ;;
    tokuly.ask.v1.ComplimentService/MarkFlamesSeen) printf '%s\n' "unary" ;;
    tokuly.ask.v1.ComplimentService/BuyHint) printf '%s\n' "unary" ;;
    tokuly.ask.v1.ComplimentService/GetTopFlames) printf '%s\n' "unary" ;;
    tokuly.ask.v1.PromptService/CreatePrompt) printf '%s\n' "unary" ;;
    tokuly.ask.v1.PromptService/ClosePrompt) printf '%s\n' "unary" ;;
    tokuly.ask.v1.PromptService/DeletePrompt) printf '%s\n' "unary" ;;
    tokuly.ask.v1.PromptService/GetPrompt) printf '%s\n' "unary" ;;
    tokuly.ask.v1.PromptService/ListPrompts) printf '%s\n' "unary" ;;
    tokuly.ask.v1.PromptService/ListFriendPrompts) printf '%s\n' "unary" ;;
    tokuly.ask.v1.PromptService/RespondToPrompt) printf '%s\n' "unary" ;;
    tokuly.ask.v1.PromptService/ListPromptResponses) printf '%s\n' "unary" ;;
    tokuly.ask.v1.PromptService/ListPublishedResponses) printf '%s\n' "unary" ;;
    tokuly.ask.v1.PromptService/SetResponsePublished) printf '%s\n' "unary" ;;
    tokuly.ask.v1.PromptService/ReleaseResponse) printf '%s\n' "unary" ;;
    tokuly.ask.v1.PromptService/DeleteResponse) printf '%s\n' "unary" ;;
    tokuly.ask.v1.QuestionBoxService/GetSettings) printf '%s\n' "unary" ;;
    tokuly.ask.v1.QuestionBoxService/UpdateSettings) printf '%s\n' "unary" ;;
    tokuly.ask.v1.QuestionBoxService/GetBox) printf '%s\n' "unary" ;;
    tokuly.ask.v1.QuestionBoxService/AskQuestion) printf '%s\n' "unary" ;;
    tokuly.ask.v1.QuestionBoxService/ListAskedQuestions) printf '%s\n' "unary" ;;
    tokuly.ask.v1.QuestionBoxService/WithdrawQuestion) printf '%s\n' "unary" ;;
    tokuly.ask.v1.QuestionBoxService/ListInbox) printf '%s\n' "unary" ;;
    tokuly.ask.v1.QuestionBoxService/GetInboxCounts) printf '%s\n' "unary" ;;
    tokuly.ask.v1.QuestionBoxService/MarkQuestionsRead) printf '%s\n' "unary" ;;
    tokuly.ask.v1.QuestionBoxService/MoveQuestion) printf '%s\n' "unary" ;;
    tokuly.ask.v1.QuestionBoxService/DeleteQuestion) printf '%s\n' "unary" ;;
    tokuly.ask.v1.QuestionBoxService/AnswerQuestion) printf '%s\n' "unary" ;;
    tokuly.ask.v1.QuestionBoxService/UpdateAnswer) printf '%s\n' "unary" ;;
    tokuly.ask.v1.QuestionBoxService/DeleteAnswer) printf '%s\n' "unary" ;;
    tokuly.ask.v1.QuestionBoxService/ListAnswers) printf '%s\n' "unary" ;;
    tokuly.ask.v1.QuestionBoxService/GetQuestion) printf '%s\n' "unary" ;;
    tokuly.ask.v1.QuestionBoxService/BlockSender) printf '%s\n' "unary" ;;
    tokuly.ask.v1.QuestionBoxService/ListSenderBlocks) printf '%s\n' "unary" ;;
    tokuly.ask.v1.QuestionBoxService/UnblockSender) printf '%s\n' "unary" ;;
    tokuly.chat.v1.AssistAdminService/GetAssistInstance) printf '%s\n' "unary" ;;
    tokuly.chat.v1.AssistAdminService/UpdateAssistProvider) printf '%s\n' "unary" ;;
    tokuly.chat.v1.AssistAdminService/SetDefaultAssistProvider) printf '%s\n' "unary" ;;
    tokuly.chat.v1.AssistService/RewriteDraft) printf '%s\n' "unary" ;;
    tokuly.chat.v1.AssistService/SuggestReplies) printf '%s\n' "unary" ;;
    tokuly.chat.v1.AssistService/TranslateMessage) printf '%s\n' "unary" ;;
    tokuly.chat.v1.AssistService/GetAssistSettings) printf '%s\n' "unary" ;;
    tokuly.chat.v1.AssistService/ChooseAssistProvider) printf '%s\n' "unary" ;;
    tokuly.chat.v1.AssistService/SetOwnApiKey) printf '%s\n' "unary" ;;
    tokuly.chat.v1.AssistService/RemoveOwnApiKey) printf '%s\n' "unary" ;;
    tokuly.chat.v1.AssistService/SetAiMessageConsent) printf '%s\n' "unary" ;;
    tokuly.chat.v1.AssistService/OpenBotConversation) printf '%s\n' "unary" ;;
    tokuly.chat.v1.AssistService/SetBotEnabled) printf '%s\n' "unary" ;;
    tokuly.chat.v1.AssistService/SetBotToolAllowed) printf '%s\n' "unary" ;;
    tokuly.chat.v1.CallService/StartCall) printf '%s\n' "unary" ;;
    tokuly.chat.v1.CallService/JoinCall) printf '%s\n' "unary" ;;
    tokuly.chat.v1.CallService/DeclineCall) printf '%s\n' "unary" ;;
    tokuly.chat.v1.CallService/LeaveCall) printf '%s\n' "unary" ;;
    tokuly.chat.v1.CallService/GetCall) printf '%s\n' "unary" ;;
    tokuly.chat.v1.CallService/ListCalls) printf '%s\n' "unary" ;;
    tokuly.chat.v1.ConversationService/GetCapabilities) printf '%s\n' "unary" ;;
    tokuly.chat.v1.ConversationService/OpenDirect) printf '%s\n' "unary" ;;
    tokuly.chat.v1.ConversationService/CreateGroup) printf '%s\n' "unary" ;;
    tokuly.chat.v1.ConversationService/GetConversation) printf '%s\n' "unary" ;;
    tokuly.chat.v1.ConversationService/ListConversations) printf '%s\n' "unary" ;;
    tokuly.chat.v1.ConversationService/UpdateGroup) printf '%s\n' "unary" ;;
    tokuly.chat.v1.ConversationService/ListMembers) printf '%s\n' "unary" ;;
    tokuly.chat.v1.ConversationService/AddMembers) printf '%s\n' "unary" ;;
    tokuly.chat.v1.ConversationService/RemoveMember) printf '%s\n' "unary" ;;
    tokuly.chat.v1.ConversationService/SetMemberRole) printf '%s\n' "unary" ;;
    tokuly.chat.v1.ConversationService/LeaveConversation) printf '%s\n' "unary" ;;
    tokuly.chat.v1.ConversationService/UpdatePreferences) printf '%s\n' "unary" ;;
    tokuly.chat.v1.ConversationService/HideConversation) printf '%s\n' "unary" ;;
    tokuly.chat.v1.ConversationService/RespondToRequest) printf '%s\n' "unary" ;;
    tokuly.chat.v1.ConversationService/MarkRead) printf '%s\n' "unary" ;;
    tokuly.chat.v1.ConversationService/GetUnreadCounts) printf '%s\n' "unary" ;;
    tokuly.chat.v1.MessageService/SendMessage) printf '%s\n' "unary" ;;
    tokuly.chat.v1.MessageService/SendHello) printf '%s\n' "unary" ;;
    tokuly.chat.v1.MessageService/EditMessage) printf '%s\n' "unary" ;;
    tokuly.chat.v1.MessageService/DeleteMessage) printf '%s\n' "unary" ;;
    tokuly.chat.v1.MessageService/GetMessage) printf '%s\n' "unary" ;;
    tokuly.chat.v1.MessageService/ListMessages) printf '%s\n' "unary" ;;
    tokuly.chat.v1.MessageService/SearchMessages) printf '%s\n' "unary" ;;
    tokuly.chat.v1.MessageService/ForwardMessages) printf '%s\n' "unary" ;;
    tokuly.chat.v1.MessageService/AddReaction) printf '%s\n' "unary" ;;
    tokuly.chat.v1.MessageService/RemoveReaction) printf '%s\n' "unary" ;;
    tokuly.chat.v1.MessageService/ListReactions) printf '%s\n' "unary" ;;
    tokuly.chat.v1.MessageService/PinMessage) printf '%s\n' "unary" ;;
    tokuly.chat.v1.MessageService/UnpinMessage) printf '%s\n' "unary" ;;
    tokuly.chat.v1.MessageService/ListPinnedMessages) printf '%s\n' "unary" ;;
    tokuly.chat.v1.MessageService/ListReadReceipts) printf '%s\n' "unary" ;;
    tokuly.chat.v1.MessageService/ListSharedMedia) printf '%s\n' "unary" ;;
    tokuly.chat.v1.PovService/RequestPov) printf '%s\n' "unary" ;;
    tokuly.chat.v1.PovService/AnswerPov) printf '%s\n' "unary" ;;
    tokuly.chat.v1.PovService/DeclinePov) printf '%s\n' "unary" ;;
    tokuly.chat.v1.PovService/CancelPov) printf '%s\n' "unary" ;;
    tokuly.chat.v1.PovService/SavePov) printf '%s\n' "unary" ;;
    tokuly.community.v1.CommunityBoardService/CreateChannel) printf '%s\n' "unary" ;;
    tokuly.community.v1.CommunityBoardService/UpdateChannel) printf '%s\n' "unary" ;;
    tokuly.community.v1.CommunityBoardService/DeleteChannel) printf '%s\n' "unary" ;;
    tokuly.community.v1.CommunityBoardService/ReorderChannels) printf '%s\n' "unary" ;;
    tokuly.community.v1.CommunityBoardService/ListChannels) printf '%s\n' "unary" ;;
    tokuly.community.v1.CommunityBoardService/CreateThread) printf '%s\n' "unary" ;;
    tokuly.community.v1.CommunityBoardService/GetThread) printf '%s\n' "unary" ;;
    tokuly.community.v1.CommunityBoardService/UpdateThread) printf '%s\n' "unary" ;;
    tokuly.community.v1.CommunityBoardService/DeleteThread) printf '%s\n' "unary" ;;
    tokuly.community.v1.CommunityBoardService/ListThreads) printf '%s\n' "unary" ;;
    tokuly.community.v1.CommunityBoardService/ListAnnouncements) printf '%s\n' "unary" ;;
    tokuly.community.v1.CommunityBoardService/ListFollowedThreads) printf '%s\n' "unary" ;;
    tokuly.community.v1.CommunityBoardService/PinThread) printf '%s\n' "unary" ;;
    tokuly.community.v1.CommunityBoardService/LockThread) printf '%s\n' "unary" ;;
    tokuly.community.v1.CommunityBoardService/SetAnnouncement) printf '%s\n' "unary" ;;
    tokuly.community.v1.CommunityBoardService/SetThreadFollow) printf '%s\n' "unary" ;;
    tokuly.community.v1.CommunityBoardService/MarkRead) printf '%s\n' "unary" ;;
    tokuly.community.v1.CommunityBoardService/VotePoll) printf '%s\n' "unary" ;;
    tokuly.community.v1.CommunityBoardService/ClosePoll) printf '%s\n' "unary" ;;
    tokuly.community.v1.CommunityBoardService/CreateReply) printf '%s\n' "unary" ;;
    tokuly.community.v1.CommunityBoardService/GetReply) printf '%s\n' "unary" ;;
    tokuly.community.v1.CommunityBoardService/UpdateReply) printf '%s\n' "unary" ;;
    tokuly.community.v1.CommunityBoardService/DeleteReply) printf '%s\n' "unary" ;;
    tokuly.community.v1.CommunityBoardService/ListReplies) printf '%s\n' "unary" ;;
    tokuly.community.v1.CommunityDiscoveryService/ListDirectory) printf '%s\n' "unary" ;;
    tokuly.community.v1.CommunityDiscoveryService/ListTrending) printf '%s\n' "unary" ;;
    tokuly.community.v1.CommunityDiscoveryService/ListFriendsCommunities) printf '%s\n' "unary" ;;
    tokuly.community.v1.CommunityDiscoveryService/ListSchoolCommunities) printf '%s\n' "unary" ;;
    tokuly.community.v1.CommunityDiscoveryService/ListPopularTags) printf '%s\n' "unary" ;;
    tokuly.community.v1.CommunityEventService/CreateEvent) printf '%s\n' "unary" ;;
    tokuly.community.v1.CommunityEventService/UpdateEvent) printf '%s\n' "unary" ;;
    tokuly.community.v1.CommunityEventService/CancelEvent) printf '%s\n' "unary" ;;
    tokuly.community.v1.CommunityEventService/DeleteEvent) printf '%s\n' "unary" ;;
    tokuly.community.v1.CommunityEventService/GetEvent) printf '%s\n' "unary" ;;
    tokuly.community.v1.CommunityEventService/ListEvents) printf '%s\n' "unary" ;;
    tokuly.community.v1.CommunityEventService/ListMyEvents) printf '%s\n' "unary" ;;
    tokuly.community.v1.CommunityEventService/Rsvp) printf '%s\n' "unary" ;;
    tokuly.community.v1.CommunityEventService/ListAttendees) printf '%s\n' "unary" ;;
    tokuly.community.v1.CommunityEventService/GetCheckInCode) printf '%s\n' "unary" ;;
    tokuly.community.v1.CommunityEventService/CheckIn) printf '%s\n' "unary" ;;
    tokuly.community.v1.CommunityEventService/CheckInAttendee) printf '%s\n' "unary" ;;
    tokuly.community.v1.CommunityModerationService/RemoveMember) printf '%s\n' "unary" ;;
    tokuly.community.v1.CommunityModerationService/BanMember) printf '%s\n' "unary" ;;
    tokuly.community.v1.CommunityModerationService/UnbanMember) printf '%s\n' "unary" ;;
    tokuly.community.v1.CommunityModerationService/ListBans) printf '%s\n' "unary" ;;
    tokuly.community.v1.CommunityModerationService/TimeoutMember) printf '%s\n' "unary" ;;
    tokuly.community.v1.CommunityModerationService/ClearTimeout) printf '%s\n' "unary" ;;
    tokuly.community.v1.CommunityModerationService/GetSafetySettings) printf '%s\n' "unary" ;;
    tokuly.community.v1.CommunityModerationService/UpdateSafetySettings) printf '%s\n' "unary" ;;
    tokuly.community.v1.CommunityModerationService/SetSlowMode) printf '%s\n' "unary" ;;
    tokuly.community.v1.CommunityModerationService/ListReviewQueue) printf '%s\n' "unary" ;;
    tokuly.community.v1.CommunityModerationService/ReviewPost) printf '%s\n' "unary" ;;
    tokuly.community.v1.CommunityModerationService/RevealAuthor) printf '%s\n' "unary" ;;
    tokuly.community.v1.CommunityModerationService/GetContentHistory) printf '%s\n' "unary" ;;
    tokuly.community.v1.CommunityModerationService/ListModerationLog) printf '%s\n' "unary" ;;
    tokuly.community.v1.CommunityService/CreateCommunity) printf '%s\n' "unary" ;;
    tokuly.community.v1.CommunityService/GetCommunity) printf '%s\n' "unary" ;;
    tokuly.community.v1.CommunityService/UpdateCommunity) printf '%s\n' "unary" ;;
    tokuly.community.v1.CommunityService/DeleteCommunity) printf '%s\n' "unary" ;;
    tokuly.community.v1.CommunityService/CheckHandle) printf '%s\n' "unary" ;;
    tokuly.community.v1.CommunityService/TransferOwnership) printf '%s\n' "unary" ;;
    tokuly.community.v1.CommunityService/ListMyCommunities) printf '%s\n' "unary" ;;
    tokuly.community.v1.CommunityService/ListUserCommunities) printf '%s\n' "unary" ;;
    tokuly.community.v1.CommunityService/JoinCommunity) printf '%s\n' "unary" ;;
    tokuly.community.v1.CommunityService/PreviewInvite) printf '%s\n' "unary" ;;
    tokuly.community.v1.CommunityService/LeaveCommunity) printf '%s\n' "unary" ;;
    tokuly.community.v1.CommunityService/CancelJoinRequest) printf '%s\n' "unary" ;;
    tokuly.community.v1.CommunityService/ListJoinRequests) printf '%s\n' "unary" ;;
    tokuly.community.v1.CommunityService/RespondJoinRequest) printf '%s\n' "unary" ;;
    tokuly.community.v1.CommunityService/ListMembers) printf '%s\n' "unary" ;;
    tokuly.community.v1.CommunityService/GetMember) printf '%s\n' "unary" ;;
    tokuly.community.v1.CommunityService/SetMemberRole) printf '%s\n' "unary" ;;
    tokuly.community.v1.CommunityService/UpdateMembership) printf '%s\n' "unary" ;;
    tokuly.community.v1.CommunityService/CreateInvite) printf '%s\n' "unary" ;;
    tokuly.community.v1.CommunityService/ListInvites) printf '%s\n' "unary" ;;
    tokuly.community.v1.CommunityService/RevokeInvite) printf '%s\n' "unary" ;;
    tokuly.dev.v1.AppService/CreateApp) printf '%s\n' "unary" ;;
    tokuly.dev.v1.AppService/UpdateApp) printf '%s\n' "unary" ;;
    tokuly.dev.v1.AppService/GetApp) printf '%s\n' "unary" ;;
    tokuly.dev.v1.AppService/ListApps) printf '%s\n' "unary" ;;
    tokuly.dev.v1.AppService/DeleteApp) printf '%s\n' "unary" ;;
    tokuly.dev.v1.AppService/RotateClientSecret) printf '%s\n' "unary" ;;
    tokuly.dev.v1.AppService/ListAppUsers) printf '%s\n' "unary" ;;
    tokuly.dev.v1.AuthorizationService/GetPublicApp) printf '%s\n' "unary" ;;
    tokuly.dev.v1.AuthorizationService/GetConsent) printf '%s\n' "unary" ;;
    tokuly.dev.v1.AuthorizationService/ApproveAuthorization) printf '%s\n' "unary" ;;
    tokuly.dev.v1.AuthorizationService/DenyAuthorization) printf '%s\n' "unary" ;;
    tokuly.dev.v1.AuthorizationService/GetDeviceConsent) printf '%s\n' "unary" ;;
    tokuly.dev.v1.AuthorizationService/ApproveDevice) printf '%s\n' "unary" ;;
    tokuly.dev.v1.AuthorizationService/DenyDevice) printf '%s\n' "unary" ;;
    tokuly.dev.v1.AuthorizationService/ListAuthorizedApps) printf '%s\n' "unary" ;;
    tokuly.dev.v1.AuthorizationService/RevokeAuthorizedApp) printf '%s\n' "unary" ;;
    tokuly.dev.v1.BotService/CreateBot) printf '%s\n' "unary" ;;
    tokuly.dev.v1.BotService/GetBot) printf '%s\n' "unary" ;;
    tokuly.dev.v1.BotService/ListBots) printf '%s\n' "unary" ;;
    tokuly.dev.v1.BotService/UpdateBot) printf '%s\n' "unary" ;;
    tokuly.dev.v1.BotService/SetBotDisabled) printf '%s\n' "unary" ;;
    tokuly.dev.v1.BotService/DeleteBot) printf '%s\n' "unary" ;;
    tokuly.dev.v1.BotService/CreateBotToken) printf '%s\n' "unary" ;;
    tokuly.dev.v1.BotService/ListBotTokens) printf '%s\n' "unary" ;;
    tokuly.dev.v1.BotService/RevokeBotToken) printf '%s\n' "unary" ;;
    tokuly.dev.v1.BotService/OfferBotTransfer) printf '%s\n' "unary" ;;
    tokuly.dev.v1.BotService/ListBotTransfers) printf '%s\n' "unary" ;;
    tokuly.dev.v1.BotService/AcceptBotTransfer) printf '%s\n' "unary" ;;
    tokuly.dev.v1.BotService/CancelBotTransfer) printf '%s\n' "unary" ;;
    tokuly.dev.v1.MiniAppReviewService/ListMiniAppReviews) printf '%s\n' "unary" ;;
    tokuly.dev.v1.MiniAppReviewService/ReviewMiniApp) printf '%s\n' "unary" ;;
    tokuly.dev.v1.MiniAppService/ListMiniAppScopes) printf '%s\n' "unary" ;;
    tokuly.dev.v1.MiniAppService/GetMiniAppReview) printf '%s\n' "unary" ;;
    tokuly.dev.v1.MiniAppService/SetMiniAppManifest) printf '%s\n' "unary" ;;
    tokuly.dev.v1.MiniAppService/SubmitMiniApp) printf '%s\n' "unary" ;;
    tokuly.dev.v1.MiniAppService/DeleteMiniApp) printf '%s\n' "unary" ;;
    tokuly.dev.v1.MiniAppService/GetMiniApp) printf '%s\n' "unary" ;;
    tokuly.dev.v1.MiniAppService/ListMiniApps) printf '%s\n' "unary" ;;
    tokuly.dev.v1.MiniAppService/GrantMiniApp) printf '%s\n' "unary" ;;
    tokuly.dev.v1.MiniAppService/RevokeMiniAppGrant) printf '%s\n' "unary" ;;
    tokuly.dev.v1.MiniAppService/GetMiniAppPeople) printf '%s\n' "unary" ;;
    tokuly.dev.v1.MiniAppService/CheckMiniAppFriends) printf '%s\n' "unary" ;;
    tokuly.dev.v1.MiniAppService/StartMiniAppSignIn) printf '%s\n' "unary" ;;
    tokuly.dev.v1.ReferenceService/ListServices) printf '%s\n' "unary" ;;
    tokuly.dev.v1.ReferenceService/GetMethod) printf '%s\n' "unary" ;;
    tokuly.dev.v1.TokenService/ListScopes) printf '%s\n' "unary" ;;
    tokuly.dev.v1.TokenService/CreateToken) printf '%s\n' "unary" ;;
    tokuly.dev.v1.TokenService/ListTokens) printf '%s\n' "unary" ;;
    tokuly.dev.v1.TokenService/RevokeToken) printf '%s\n' "unary" ;;
    tokuly.dev.v1.TokenService/GetCurrentToken) printf '%s\n' "unary" ;;
    tokuly.dev.v1.UsageService/GetUsage) printf '%s\n' "unary" ;;
    tokuly.dev.v1.WebhookService/ListEventTypes) printf '%s\n' "unary" ;;
    tokuly.dev.v1.WebhookService/CreateWebhook) printf '%s\n' "unary" ;;
    tokuly.dev.v1.WebhookService/UpdateWebhook) printf '%s\n' "unary" ;;
    tokuly.dev.v1.WebhookService/GetWebhook) printf '%s\n' "unary" ;;
    tokuly.dev.v1.WebhookService/ListWebhooks) printf '%s\n' "unary" ;;
    tokuly.dev.v1.WebhookService/DeleteWebhook) printf '%s\n' "unary" ;;
    tokuly.dev.v1.WebhookService/RotateWebhookSecret) printf '%s\n' "unary" ;;
    tokuly.dev.v1.WebhookService/PingWebhook) printf '%s\n' "unary" ;;
    tokuly.dev.v1.WebhookService/ListDeliveries) printf '%s\n' "unary" ;;
    tokuly.dev.v1.WebhookService/GetDelivery) printf '%s\n' "unary" ;;
    tokuly.dev.v1.WebhookService/ReplayDelivery) printf '%s\n' "unary" ;;
    tokuly.emoji.v1.EmojiAdminService/ListReviewQueue) printf '%s\n' "unary" ;;
    tokuly.emoji.v1.EmojiAdminService/ApproveEmoji) printf '%s\n' "unary" ;;
    tokuly.emoji.v1.EmojiAdminService/RejectEmoji) printf '%s\n' "unary" ;;
    tokuly.emoji.v1.EmojiAdminService/ListEmoji) printf '%s\n' "unary" ;;
    tokuly.emoji.v1.EmojiAdminService/AddEmoji) printf '%s\n' "unary" ;;
    tokuly.emoji.v1.EmojiAdminService/UpdateEmoji) printf '%s\n' "unary" ;;
    tokuly.emoji.v1.EmojiAdminService/DisableEmoji) printf '%s\n' "unary" ;;
    tokuly.emoji.v1.EmojiAdminService/EnableEmoji) printf '%s\n' "unary" ;;
    tokuly.emoji.v1.EmojiAdminService/DeleteEmoji) printf '%s\n' "unary" ;;
    tokuly.emoji.v1.EmojiAdminService/BulkUpdateEmoji) printf '%s\n' "unary" ;;
    tokuly.emoji.v1.EmojiAdminService/BulkDeleteEmoji) printf '%s\n' "unary" ;;
    tokuly.emoji.v1.EmojiAdminService/SetSubmitterTrusted) printf '%s\n' "unary" ;;
    tokuly.emoji.v1.EmojiAdminService/ListTrustedSubmitters) printf '%s\n' "unary" ;;
    tokuly.emoji.v1.EmojiAdminService/CreateCategory) printf '%s\n' "unary" ;;
    tokuly.emoji.v1.EmojiAdminService/RenameCategory) printf '%s\n' "unary" ;;
    tokuly.emoji.v1.EmojiAdminService/ReorderCategories) printf '%s\n' "unary" ;;
    tokuly.emoji.v1.EmojiAdminService/DeleteCategory) printf '%s\n' "unary" ;;
    tokuly.emoji.v1.EmojiAdminService/StartImport) printf '%s\n' "unary" ;;
    tokuly.emoji.v1.EmojiAdminService/GetImport) printf '%s\n' "unary" ;;
    tokuly.emoji.v1.EmojiAdminService/ListImports) printf '%s\n' "unary" ;;
    tokuly.emoji.v1.EmojiAdminService/StartExport) printf '%s\n' "unary" ;;
    tokuly.emoji.v1.EmojiAdminService/GetExport) printf '%s\n' "unary" ;;
    tokuly.emoji.v1.EmojiAdminService/ListExports) printf '%s\n' "unary" ;;
    tokuly.emoji.v1.EmojiService/GetCatalog) printf '%s\n' "unary" ;;
    tokuly.emoji.v1.EmojiService/GetCatalogChanges) printf '%s\n' "unary" ;;
    tokuly.emoji.v1.EmojiService/SearchEmoji) printf '%s\n' "unary" ;;
    tokuly.emoji.v1.EmojiService/ListPopularEmoji) printf '%s\n' "unary" ;;
    tokuly.emoji.v1.EmojiService/ListNewestEmoji) printf '%s\n' "unary" ;;
    tokuly.emoji.v1.EmojiService/GetEmoji) printf '%s\n' "unary" ;;
    tokuly.emoji.v1.EmojiService/ListCategories) printf '%s\n' "unary" ;;
    tokuly.emoji.v1.EmojiService/ListAuthorEmoji) printf '%s\n' "unary" ;;
    tokuly.emoji.v1.EmojiService/GetDeck) printf '%s\n' "unary" ;;
    tokuly.emoji.v1.EmojiService/SetDeck) printf '%s\n' "unary" ;;
    tokuly.emoji.v1.EmojiService/ResetDeck) printf '%s\n' "unary" ;;
    tokuly.emoji.v1.EmojiService/RecordUse) printf '%s\n' "unary" ;;
    tokuly.emoji.v1.EmojiService/ListRecentEmoji) printf '%s\n' "unary" ;;
    tokuly.emoji.v1.EmojiService/ClearRecentEmoji) printf '%s\n' "unary" ;;
    tokuly.emoji.v1.EmojiSubmissionService/GetSubmitterProfile) printf '%s\n' "unary" ;;
    tokuly.emoji.v1.EmojiSubmissionService/CheckName) printf '%s\n' "unary" ;;
    tokuly.emoji.v1.EmojiSubmissionService/SubmitEmoji) printf '%s\n' "unary" ;;
    tokuly.emoji.v1.EmojiSubmissionService/UpdateSubmission) printf '%s\n' "unary" ;;
    tokuly.emoji.v1.EmojiSubmissionService/WithdrawSubmission) printf '%s\n' "unary" ;;
    tokuly.emoji.v1.EmojiSubmissionService/ListMySubmissions) printf '%s\n' "unary" ;;
    tokuly.engagement.v1.BookmarkService/AddBookmark) printf '%s\n' "unary" ;;
    tokuly.engagement.v1.BookmarkService/RemoveBookmark) printf '%s\n' "unary" ;;
    tokuly.engagement.v1.BookmarkService/ListBookmarks) printf '%s\n' "unary" ;;
    tokuly.engagement.v1.BookmarkService/ListCollections) printf '%s\n' "unary" ;;
    tokuly.engagement.v1.BookmarkService/CreateCollection) printf '%s\n' "unary" ;;
    tokuly.engagement.v1.BookmarkService/UpdateCollection) printf '%s\n' "unary" ;;
    tokuly.engagement.v1.BookmarkService/DeleteCollection) printf '%s\n' "unary" ;;
    tokuly.engagement.v1.CommentModerationService/ListReceivedComments) printf '%s\n' "unary" ;;
    tokuly.engagement.v1.CommentModerationService/ApproveComment) printf '%s\n' "unary" ;;
    tokuly.engagement.v1.CommentModerationService/HideComment) printf '%s\n' "unary" ;;
    tokuly.engagement.v1.CommentModerationService/GetModerationSettings) printf '%s\n' "unary" ;;
    tokuly.engagement.v1.CommentModerationService/UpdateModerationSettings) printf '%s\n' "unary" ;;
    tokuly.engagement.v1.CommentModerationService/BlockCommenter) printf '%s\n' "unary" ;;
    tokuly.engagement.v1.CommentModerationService/UnblockCommenter) printf '%s\n' "unary" ;;
    tokuly.engagement.v1.CommentModerationService/ListBlockedCommenters) printf '%s\n' "unary" ;;
    tokuly.engagement.v1.CommentService/ListComments) printf '%s\n' "unary" ;;
    tokuly.engagement.v1.CommentService/ListReplies) printf '%s\n' "unary" ;;
    tokuly.engagement.v1.CommentService/GetComment) printf '%s\n' "unary" ;;
    tokuly.engagement.v1.CommentService/CreateComment) printf '%s\n' "unary" ;;
    tokuly.engagement.v1.CommentService/UpdateComment) printf '%s\n' "unary" ;;
    tokuly.engagement.v1.CommentService/DeleteComment) printf '%s\n' "unary" ;;
    tokuly.engagement.v1.CommentService/PinComment) printf '%s\n' "unary" ;;
    tokuly.engagement.v1.CommentService/UnpinComment) printf '%s\n' "unary" ;;
    tokuly.engagement.v1.CommentService/SetCommentHeart) printf '%s\n' "unary" ;;
    tokuly.engagement.v1.CommentService/ListMyComments) printf '%s\n' "unary" ;;
    tokuly.engagement.v1.EngagementService/GetEngagement) printf '%s\n' "unary" ;;
    tokuly.engagement.v1.EngagementService/BatchGetEngagement) printf '%s\n' "unary" ;;
    tokuly.engagement.v1.EngagementService/RecordShare) printf '%s\n' "unary" ;;
    tokuly.engagement.v1.EngagementService/GetShareStats) printf '%s\n' "unary" ;;
    tokuly.engagement.v1.ReactionService/SetReaction) printf '%s\n' "unary" ;;
    tokuly.engagement.v1.ReactionService/RemoveReaction) printf '%s\n' "unary" ;;
    tokuly.engagement.v1.ReactionService/ListReactions) printf '%s\n' "unary" ;;
    tokuly.engagement.v1.ReactionService/ListMyReactions) printf '%s\n' "unary" ;;
    tokuly.engagement.v1.ReactionService/GetReactionSettings) printf '%s\n' "unary" ;;
    tokuly.engagement.v1.ReactionService/UpdateReactionSettings) printf '%s\n' "unary" ;;
    tokuly.engagement.v1.ReportService/CreateReport) printf '%s\n' "unary" ;;
    tokuly.engagement.v1.ReportService/ListMyReports) printf '%s\n' "unary" ;;
    tokuly.federation.v1.FederationAdminService/ListInstances) printf '%s\n' "unary" ;;
    tokuly.federation.v1.FederationAdminService/SetInstancePolicy) printf '%s\n' "unary" ;;
    tokuly.federation.v1.FederationAdminService/ListInstanceActions) printf '%s\n' "unary" ;;
    tokuly.federation.v1.FederationService/GetFederationSettings) printf '%s\n' "unary" ;;
    tokuly.federation.v1.FederationService/UpdateFederationSettings) printf '%s\n' "unary" ;;
    tokuly.federation.v1.FederationService/RotateFederationKey) printf '%s\n' "unary" ;;
    tokuly.federation.v1.FederationService/ListRemoteFollowers) printf '%s\n' "unary" ;;
    tokuly.federation.v1.FederationService/RemoveRemoteFollower) printf '%s\n' "unary" ;;
    tokuly.federation.v1.FederationService/LookUpRemoteAccount) printf '%s\n' "unary" ;;
    tokuly.federation.v1.FederationService/FollowRemoteAccount) printf '%s\n' "unary" ;;
    tokuly.federation.v1.FederationService/UnfollowRemoteAccount) printf '%s\n' "unary" ;;
    tokuly.federation.v1.FederationService/ListRemoteFollowing) printf '%s\n' "unary" ;;
    tokuly.federation.v1.FederationService/BlockRemoteAccount) printf '%s\n' "unary" ;;
    tokuly.federation.v1.FederationService/UnblockRemoteAccount) printf '%s\n' "unary" ;;
    tokuly.federation.v1.FederationService/HideRemoteServer) printf '%s\n' "unary" ;;
    tokuly.federation.v1.FederationService/UnhideRemoteServer) printf '%s\n' "unary" ;;
    tokuly.federation.v1.FederationService/ListHiddenRemoteServers) printf '%s\n' "unary" ;;
    tokuly.feed.v1.ActivityService/ListMyActivity) printf '%s\n' "unary" ;;
    tokuly.feed.v1.ActivityService/DeleteActivity) printf '%s\n' "unary" ;;
    tokuly.feed.v1.ActivityService/ClearActivity) printf '%s\n' "unary" ;;
    tokuly.feed.v1.ActivityService/ListUserActivity) printf '%s\n' "unary" ;;
    tokuly.feed.v1.ActivityService/ListFriendsActivity) printf '%s\n' "unary" ;;
    tokuly.feed.v1.ActivityService/GetActivityPreferences) printf '%s\n' "unary" ;;
    tokuly.feed.v1.ActivityService/SetActivityKindVisibility) printf '%s\n' "unary" ;;
    tokuly.feed.v1.HomeFeedService/ListHomeFeed) printf '%s\n' "unary" ;;
    tokuly.feed.v1.MapStoryService/ListMapStories) printf '%s\n' "unary" ;;
    tokuly.feed.v1.MapStoryService/GetMapStoryTray) printf '%s\n' "unary" ;;
    tokuly.feed.v1.MapStoryService/MarkMapStorySeen) printf '%s\n' "unary" ;;
    tokuly.feed.v1.NewsAdminService/ListManagedNewsSources) printf '%s\n' "unary" ;;
    tokuly.feed.v1.NewsAdminService/CreateNewsSource) printf '%s\n' "unary" ;;
    tokuly.feed.v1.NewsAdminService/UpdateNewsSource) printf '%s\n' "unary" ;;
    tokuly.feed.v1.NewsAdminService/DeleteNewsSource) printf '%s\n' "unary" ;;
    tokuly.feed.v1.NewsAdminService/RefreshNewsSources) printf '%s\n' "unary" ;;
    tokuly.feed.v1.NewsAdminService/RemoveNewsArticle) printf '%s\n' "unary" ;;
    tokuly.feed.v1.NewsService/ListNews) printf '%s\n' "unary" ;;
    tokuly.feed.v1.NewsService/GetNewsArticle) printf '%s\n' "unary" ;;
    tokuly.feed.v1.NewsService/RecordNewsClick) printf '%s\n' "unary" ;;
    tokuly.feed.v1.NewsService/SendNewsFeedback) printf '%s\n' "unary" ;;
    tokuly.feed.v1.NewsService/ListNewsTags) printf '%s\n' "unary" ;;
    tokuly.feed.v1.NewsService/ResetNewsInterests) printf '%s\n' "unary" ;;
    tokuly.feed.v1.NewsService/ListNewsSources) printf '%s\n' "unary" ;;
    tokuly.feed.v1.NewsService/GetNewsTrainingConsent) printf '%s\n' "unary" ;;
    tokuly.feed.v1.NewsService/SetNewsTrainingConsent) printf '%s\n' "unary" ;;
    tokuly.feed.v1.RecapService/GetRecap) printf '%s\n' "unary" ;;
    tokuly.geo.v1.FootprintService/GetCells) printf '%s\n' "unary" ;;
    tokuly.geo.v1.FootprintService/GetStats) printf '%s\n' "unary" ;;
    tokuly.geo.v1.FootprintService/GetLeaderboard) printf '%s\n' "unary" ;;
    tokuly.geo.v1.FootprintService/GetRecap) printf '%s\n' "unary" ;;
    tokuly.geo.v1.HistoryService/ListVisits) printf '%s\n' "unary" ;;
    tokuly.geo.v1.HistoryService/ListActiveDays) printf '%s\n' "unary" ;;
    tokuly.geo.v1.HistoryService/GetDay) printf '%s\n' "unary" ;;
    tokuly.geo.v1.HistoryService/GetRoute) printf '%s\n' "unary" ;;
    tokuly.geo.v1.HistoryService/SetDayMemo) printf '%s\n' "unary" ;;
    tokuly.geo.v1.HistoryService/ListNights) printf '%s\n' "unary" ;;
    tokuly.geo.v1.HistoryService/GetStats) printf '%s\n' "unary" ;;
    tokuly.geo.v1.HistoryService/DeleteHistory) printf '%s\n' "unary" ;;
    tokuly.geo.v1.ImportService/StartImport) printf '%s\n' "unary" ;;
    tokuly.geo.v1.ImportService/GetImport) printf '%s\n' "unary" ;;
    tokuly.geo.v1.ImportService/ListImports) printf '%s\n' "unary" ;;
    tokuly.geo.v1.ImportService/SetImportShared) printf '%s\n' "unary" ;;
    tokuly.geo.v1.ImportService/CancelImport) printf '%s\n' "unary" ;;
    tokuly.geo.v1.ImportService/UndoImport) printf '%s\n' "unary" ;;
    tokuly.geo.v1.LocationService/ReportLocations) printf '%s\n' "unary" ;;
    tokuly.geo.v1.LocationService/StopSharing) printf '%s\n' "unary" ;;
    tokuly.geo.v1.LocationService/ListFriendLocations) printf '%s\n' "unary" ;;
    tokuly.geo.v1.LocationService/WatchFriendLocations) printf '%s\n' "server_streaming" ;;
    tokuly.geo.v1.LocationService/GetMyLocation) printf '%s\n' "unary" ;;
    tokuly.geo.v1.LocationService/GetGhostSettings) printf '%s\n' "unary" ;;
    tokuly.geo.v1.LocationService/SetGhostMode) printf '%s\n' "unary" ;;
    tokuly.geo.v1.LocationService/ListGatherings) printf '%s\n' "unary" ;;
    tokuly.geo.v1.LocationService/CreateLiveShare) printf '%s\n' "unary" ;;
    tokuly.geo.v1.LocationService/ListLiveShares) printf '%s\n' "unary" ;;
    tokuly.geo.v1.LocationService/RevokeLiveShare) printf '%s\n' "unary" ;;
    tokuly.geo.v1.LocationService/GetLiveShare) printf '%s\n' "unary" ;;
    tokuly.geo.v1.LocationService/WatchLiveShare) printf '%s\n' "server_streaming" ;;
    tokuly.geo.v1.PlaceService/ListMyPlaces) printf '%s\n' "unary" ;;
    tokuly.geo.v1.PlaceService/CreatePlace) printf '%s\n' "unary" ;;
    tokuly.geo.v1.PlaceService/UpdatePlace) printf '%s\n' "unary" ;;
    tokuly.geo.v1.PlaceService/DeletePlace) printf '%s\n' "unary" ;;
    tokuly.geo.v1.PlaceService/GetPlace) printf '%s\n' "unary" ;;
    tokuly.geo.v1.PlaceService/SearchPlaces) printf '%s\n' "unary" ;;
    tokuly.geo.v1.PlaceService/ListPlaceSuggestions) printf '%s\n' "unary" ;;
    tokuly.geo.v1.PlaceService/DismissPlaceSuggestion) printf '%s\n' "unary" ;;
    tokuly.geo.v1.PlaceService/SavePlace) printf '%s\n' "unary" ;;
    tokuly.geo.v1.PlaceService/UnsavePlace) printf '%s\n' "unary" ;;
    tokuly.geo.v1.PlaceService/ListSavedPlaces) printf '%s\n' "unary" ;;
    tokuly.geo.v1.PlaceService/ReverseGeocode) printf '%s\n' "unary" ;;
    tokuly.geo.v1.PlaceService/CheckIn) printf '%s\n' "unary" ;;
    tokuly.geo.v1.SafetyService/CreatePlaceAlert) printf '%s\n' "unary" ;;
    tokuly.geo.v1.SafetyService/RespondPlaceAlert) printf '%s\n' "unary" ;;
    tokuly.geo.v1.SafetyService/ListPlaceAlerts) printf '%s\n' "unary" ;;
    tokuly.geo.v1.SafetyService/DeletePlaceAlert) printf '%s\n' "unary" ;;
    tokuly.geo.v1.SafetyService/TriggerSos) printf '%s\n' "unary" ;;
    tokuly.geo.v1.SafetyService/ResolveSos) printf '%s\n' "unary" ;;
    tokuly.geo.v1.SafetyService/GetActiveSos) printf '%s\n' "unary" ;;
    tokuly.geo.v1.TripService/StartTrip) printf '%s\n' "unary" ;;
    tokuly.geo.v1.TripService/EndTrip) printf '%s\n' "unary" ;;
    tokuly.geo.v1.TripService/GetTrip) printf '%s\n' "unary" ;;
    tokuly.geo.v1.TripService/ListActiveTrips) printf '%s\n' "unary" ;;
    tokuly.geo.v1.TripService/GetDirections) printf '%s\n' "unary" ;;
    tokuly.identity.v1.AccountService/GetMe) printf '%s\n' "unary" ;;
    tokuly.identity.v1.AccountService/UpdateProfile) printf '%s\n' "unary" ;;
    tokuly.identity.v1.AccountService/SetStatus) printf '%s\n' "unary" ;;
    tokuly.identity.v1.AccountService/GetSettings) printf '%s\n' "unary" ;;
    tokuly.identity.v1.AccountService/UpdateSettings) printf '%s\n' "unary" ;;
    tokuly.identity.v1.AccountService/SetBirthdate) printf '%s\n' "unary" ;;
    tokuly.identity.v1.AccountService/ChangePassword) printf '%s\n' "unary" ;;
    tokuly.identity.v1.AccountService/ChangeEmail) printf '%s\n' "unary" ;;
    tokuly.identity.v1.AccountService/ListSessions) printf '%s\n' "unary" ;;
    tokuly.identity.v1.AccountService/RevokeSession) printf '%s\n' "unary" ;;
    tokuly.identity.v1.AccountService/ListPasskeys) printf '%s\n' "unary" ;;
    tokuly.identity.v1.AccountService/DeletePasskey) printf '%s\n' "unary" ;;
    tokuly.identity.v1.AccountService/BeginTotpSetup) printf '%s\n' "unary" ;;
    tokuly.identity.v1.AccountService/EnableTotp) printf '%s\n' "unary" ;;
    tokuly.identity.v1.AccountService/DisableTotp) printf '%s\n' "unary" ;;
    tokuly.identity.v1.AccountService/ListSecurityEvents) printf '%s\n' "unary" ;;
    tokuly.identity.v1.AccountService/RequestAccountDeletion) printf '%s\n' "unary" ;;
    tokuly.identity.v1.AccountService/CancelAccountDeletion) printf '%s\n' "unary" ;;
    tokuly.identity.v1.AccountService/RequestDataExport) printf '%s\n' "unary" ;;
    tokuly.identity.v1.AccountService/ListDataExports) printf '%s\n' "unary" ;;
    tokuly.identity.v1.AccountService/ListConnections) printf '%s\n' "unary" ;;
    tokuly.identity.v1.AccountService/BeginConnection) printf '%s\n' "unary" ;;
    tokuly.identity.v1.AccountService/FinishConnection) printf '%s\n' "unary" ;;
    tokuly.identity.v1.AccountService/DeleteConnection) printf '%s\n' "unary" ;;
    tokuly.identity.v1.AccountService/UpdateProfileExtras) printf '%s\n' "unary" ;;
    tokuly.identity.v1.AccountService/PinSong) printf '%s\n' "unary" ;;
    tokuly.identity.v1.AccountService/RecheckProfileLinks) printf '%s\n' "unary" ;;
    tokuly.identity.v1.AuthService/SignUp) printf '%s\n' "unary" ;;
    tokuly.identity.v1.AuthService/SignIn) printf '%s\n' "unary" ;;
    tokuly.identity.v1.AuthService/RefreshToken) printf '%s\n' "unary" ;;
    tokuly.identity.v1.AuthService/SignOut) printf '%s\n' "unary" ;;
    tokuly.identity.v1.AuthService/CheckHandle) printf '%s\n' "unary" ;;
    tokuly.identity.v1.AuthService/GetAuthCapabilities) printf '%s\n' "unary" ;;
    tokuly.identity.v1.AuthService/BeginPasskeyRegistration) printf '%s\n' "unary" ;;
    tokuly.identity.v1.AuthService/FinishPasskeyRegistration) printf '%s\n' "unary" ;;
    tokuly.identity.v1.AuthService/BeginPasskeySignIn) printf '%s\n' "unary" ;;
    tokuly.identity.v1.AuthService/FinishPasskeySignIn) printf '%s\n' "unary" ;;
    tokuly.identity.v1.AuthService/RequestEmailVerification) printf '%s\n' "unary" ;;
    tokuly.identity.v1.AuthService/VerifyEmail) printf '%s\n' "unary" ;;
    tokuly.identity.v1.AuthService/RequestPasswordReset) printf '%s\n' "unary" ;;
    tokuly.identity.v1.AuthService/ResetPassword) printf '%s\n' "unary" ;;
    tokuly.identity.v1.AuthService/StartDeviceLogin) printf '%s\n' "unary" ;;
    tokuly.identity.v1.AuthService/PollDeviceLogin) printf '%s\n' "unary" ;;
    tokuly.identity.v1.AuthService/GetDeviceLogin) printf '%s\n' "unary" ;;
    tokuly.identity.v1.AuthService/ApproveDeviceLogin) printf '%s\n' "unary" ;;
    tokuly.identity.v1.AuthService/ListDeviceAccounts) printf '%s\n' "unary" ;;
    tokuly.identity.v1.AuthService/SwitchAccount) printf '%s\n' "unary" ;;
    tokuly.identity.v1.AuthService/RemoveDeviceAccount) printf '%s\n' "unary" ;;
    tokuly.identity.v1.AuthService/CreateWebHandoff) printf '%s\n' "unary" ;;
    tokuly.identity.v1.ProfileService/GetProfile) printf '%s\n' "unary" ;;
    tokuly.identity.v1.ProfileService/BatchGetUsers) printf '%s\n' "unary" ;;
    tokuly.identity.v1.ProfileService/SearchUsers) printf '%s\n' "unary" ;;
    tokuly.identity.v1.ProfileService/RecordProfileView) printf '%s\n' "unary" ;;
    tokuly.identity.v1.ProfileService/GetProfileViews) printf '%s\n' "unary" ;;
    tokuly.identity.v1.ProfileService/ListProfilePrompts) printf '%s\n' "unary" ;;
    tokuly.identity.v1.ProfileService/SuggestProfileTags) printf '%s\n' "unary" ;;
    tokuly.live.v1.ClipService/CreateClip) printf '%s\n' "unary" ;;
    tokuly.live.v1.ClipService/GetClip) printf '%s\n' "unary" ;;
    tokuly.live.v1.ClipService/UpdateClip) printf '%s\n' "unary" ;;
    tokuly.live.v1.ClipService/DeleteClip) printf '%s\n' "unary" ;;
    tokuly.live.v1.ClipService/ListClips) printf '%s\n' "unary" ;;
    tokuly.live.v1.LiveAnalyticsService/GetRealtimeStats) printf '%s\n' "unary" ;;
    tokuly.live.v1.LiveAnalyticsService/GetStreamAnalytics) printf '%s\n' "unary" ;;
    tokuly.live.v1.LiveAnalyticsService/ListStreamReports) printf '%s\n' "unary" ;;
    tokuly.live.v1.LiveChatService/SendChatMessage) printf '%s\n' "unary" ;;
    tokuly.live.v1.LiveChatService/ListChatMessages) printf '%s\n' "unary" ;;
    tokuly.live.v1.LiveChatService/ListChatReplay) printf '%s\n' "unary" ;;
    tokuly.live.v1.LiveChatService/DeleteChatMessage) printf '%s\n' "unary" ;;
    tokuly.live.v1.LiveChatService/PinChatMessage) printf '%s\n' "unary" ;;
    tokuly.live.v1.LiveChatService/UnpinChatMessage) printf '%s\n' "unary" ;;
    tokuly.live.v1.LiveChatService/UpdateChatSettings) printf '%s\n' "unary" ;;
    tokuly.live.v1.LiveChatService/GetBannedWords) printf '%s\n' "unary" ;;
    tokuly.live.v1.LiveChatService/SetBannedWords) printf '%s\n' "unary" ;;
    tokuly.live.v1.LiveChatService/RestrictChatUser) printf '%s\n' "unary" ;;
    tokuly.live.v1.LiveChatService/UnrestrictChatUser) printf '%s\n' "unary" ;;
    tokuly.live.v1.LiveChatService/ListChatRestrictions) printf '%s\n' "unary" ;;
    tokuly.live.v1.LiveChatService/AddModerator) printf '%s\n' "unary" ;;
    tokuly.live.v1.LiveChatService/RemoveModerator) printf '%s\n' "unary" ;;
    tokuly.live.v1.LiveChatService/ListModerators) printf '%s\n' "unary" ;;
    tokuly.live.v1.LiveGiftService/GetGiftTiers) printf '%s\n' "unary" ;;
    tokuly.live.v1.LiveGiftService/SendGift) printf '%s\n' "unary" ;;
    tokuly.live.v1.LiveGiftService/ListSentGifts) printf '%s\n' "unary" ;;
    tokuly.live.v1.LiveGiftService/ListReceivedGifts) printf '%s\n' "unary" ;;
    tokuly.live.v1.LiveGiftService/ListTopSupporters) printf '%s\n' "unary" ;;
    tokuly.live.v1.LivePollService/CreatePoll) printf '%s\n' "unary" ;;
    tokuly.live.v1.LivePollService/VotePoll) printf '%s\n' "unary" ;;
    tokuly.live.v1.LivePollService/EndPoll) printf '%s\n' "unary" ;;
    tokuly.live.v1.LivePollService/ListPolls) printf '%s\n' "unary" ;;
    tokuly.live.v1.LiveStreamService/CreateStream) printf '%s\n' "unary" ;;
    tokuly.live.v1.LiveStreamService/UpdateStream) printf '%s\n' "unary" ;;
    tokuly.live.v1.LiveStreamService/DeleteStream) printf '%s\n' "unary" ;;
    tokuly.live.v1.LiveStreamService/GetStream) printf '%s\n' "unary" ;;
    tokuly.live.v1.LiveStreamService/ListChannelStreams) printf '%s\n' "unary" ;;
    tokuly.live.v1.LiveStreamService/ListLiveStreams) printf '%s\n' "unary" ;;
    tokuly.live.v1.LiveStreamService/ListUpcomingStreams) printf '%s\n' "unary" ;;
    tokuly.live.v1.LiveStreamService/ListSubscribedStreams) printf '%s\n' "unary" ;;
    tokuly.live.v1.LiveStreamService/ListFriendStreams) printf '%s\n' "unary" ;;
    tokuly.live.v1.LiveStreamService/GetIngestInfo) printf '%s\n' "unary" ;;
    tokuly.live.v1.LiveStreamService/RotateStreamKey) printf '%s\n' "unary" ;;
    tokuly.live.v1.LiveStreamService/StartStream) printf '%s\n' "unary" ;;
    tokuly.live.v1.LiveStreamService/EndStream) printf '%s\n' "unary" ;;
    tokuly.live.v1.LiveStreamService/SetReminder) printf '%s\n' "unary" ;;
    tokuly.live.v1.LiveStreamService/ReportWatching) printf '%s\n' "unary" ;;
    tokuly.live.v1.LiveStreamService/ListViewers) printf '%s\n' "unary" ;;
    tokuly.live.v1.LiveStreamService/RaidStream) printf '%s\n' "unary" ;;
    tokuly.live.v1.LiveStreamService/GetRaidSettings) printf '%s\n' "unary" ;;
    tokuly.live.v1.LiveStreamService/SetRaidSettings) printf '%s\n' "unary" ;;
    tokuly.live.v1.OverlayService/ListOverlayPresets) printf '%s\n' "unary" ;;
    tokuly.live.v1.OverlayService/ListOverlays) printf '%s\n' "unary" ;;
    tokuly.live.v1.OverlayService/CreateOverlay) printf '%s\n' "unary" ;;
    tokuly.live.v1.OverlayService/UpdateOverlay) printf '%s\n' "unary" ;;
    tokuly.live.v1.OverlayService/DeleteOverlay) printf '%s\n' "unary" ;;
    tokuly.live.v1.OverlayService/RotateOverlayToken) printf '%s\n' "unary" ;;
    tokuly.live.v1.OverlayService/GetOverlay) printf '%s\n' "unary" ;;
    tokuly.live.v1.OverlayService/SendTestAlert) printf '%s\n' "unary" ;;
    tokuly.media.v1.MediaService/CreateUpload) printf '%s\n' "unary" ;;
    tokuly.media.v1.MediaService/GetUploadParts) printf '%s\n' "unary" ;;
    tokuly.media.v1.MediaService/CompleteUpload) printf '%s\n' "unary" ;;
    tokuly.media.v1.MediaService/AbortUpload) printf '%s\n' "unary" ;;
    tokuly.media.v1.MediaService/GetAsset) printf '%s\n' "unary" ;;
    tokuly.media.v1.MediaService/BatchGetAssets) printf '%s\n' "unary" ;;
    tokuly.media.v1.MediaService/WatchAsset) printf '%s\n' "server_streaming" ;;
    tokuly.media.v1.MediaService/DeleteAsset) printf '%s\n' "unary" ;;
    tokuly.media.v1.MediaService/GetLinkPreview) printf '%s\n' "unary" ;;
    tokuly.moments.v1.MomentAdminService/ListPromptRegions) printf '%s\n' "unary" ;;
    tokuly.moments.v1.MomentAdminService/SendPromptNow) printf '%s\n' "unary" ;;
    tokuly.moments.v1.MomentReactionService/React) printf '%s\n' "unary" ;;
    tokuly.moments.v1.MomentReactionService/RemoveReaction) printf '%s\n' "unary" ;;
    tokuly.moments.v1.MomentReactionService/ListReactions) printf '%s\n' "unary" ;;
    tokuly.moments.v1.MomentReactionService/ListRealmojis) printf '%s\n' "unary" ;;
    tokuly.moments.v1.MomentReactionService/SetRealmoji) printf '%s\n' "unary" ;;
    tokuly.moments.v1.MomentReactionService/DeleteRealmoji) printf '%s\n' "unary" ;;
    tokuly.moments.v1.MomentService/GetToday) printf '%s\n' "unary" ;;
    tokuly.moments.v1.MomentService/PostMoment) printf '%s\n' "unary" ;;
    tokuly.moments.v1.MomentService/DeleteMoment) printf '%s\n' "unary" ;;
    tokuly.moments.v1.MomentService/GetMoment) printf '%s\n' "unary" ;;
    tokuly.moments.v1.MomentService/ListFriendMoments) printf '%s\n' "unary" ;;
    tokuly.moments.v1.MomentService/ListMapMoments) printf '%s\n' "unary" ;;
    tokuly.moments.v1.MomentService/GetCalendar) printf '%s\n' "unary" ;;
    tokuly.moments.v1.MomentService/GetMomentSettings) printf '%s\n' "unary" ;;
    tokuly.moments.v1.MomentService/UpdateMomentSettings) printf '%s\n' "unary" ;;
    tokuly.notes.v1.AntennaService/CreateAntenna) printf '%s\n' "unary" ;;
    tokuly.notes.v1.AntennaService/UpdateAntenna) printf '%s\n' "unary" ;;
    tokuly.notes.v1.AntennaService/DeleteAntenna) printf '%s\n' "unary" ;;
    tokuly.notes.v1.AntennaService/GetAntenna) printf '%s\n' "unary" ;;
    tokuly.notes.v1.AntennaService/ListAntennas) printf '%s\n' "unary" ;;
    tokuly.notes.v1.AntennaService/GetAntennaTimeline) printf '%s\n' "unary" ;;
    tokuly.notes.v1.ClipService/CreateClip) printf '%s\n' "unary" ;;
    tokuly.notes.v1.ClipService/UpdateClip) printf '%s\n' "unary" ;;
    tokuly.notes.v1.ClipService/DeleteClip) printf '%s\n' "unary" ;;
    tokuly.notes.v1.ClipService/GetClip) printf '%s\n' "unary" ;;
    tokuly.notes.v1.ClipService/ListClips) printf '%s\n' "unary" ;;
    tokuly.notes.v1.ClipService/AddNoteToClip) printf '%s\n' "unary" ;;
    tokuly.notes.v1.ClipService/RemoveNoteFromClip) printf '%s\n' "unary" ;;
    tokuly.notes.v1.ClipService/GetClipNotes) printf '%s\n' "unary" ;;
    tokuly.notes.v1.ClipService/ListNoteClips) printf '%s\n' "unary" ;;
    tokuly.notes.v1.NoteChannelService/CreateChannel) printf '%s\n' "unary" ;;
    tokuly.notes.v1.NoteChannelService/UpdateChannel) printf '%s\n' "unary" ;;
    tokuly.notes.v1.NoteChannelService/ArchiveChannel) printf '%s\n' "unary" ;;
    tokuly.notes.v1.NoteChannelService/GetChannel) printf '%s\n' "unary" ;;
    tokuly.notes.v1.NoteChannelService/ListChannels) printf '%s\n' "unary" ;;
    tokuly.notes.v1.NoteChannelService/FollowChannel) printf '%s\n' "unary" ;;
    tokuly.notes.v1.NoteChannelService/UnfollowChannel) printf '%s\n' "unary" ;;
    tokuly.notes.v1.NoteChannelService/AddChannelModerator) printf '%s\n' "unary" ;;
    tokuly.notes.v1.NoteChannelService/RemoveChannelModerator) printf '%s\n' "unary" ;;
    tokuly.notes.v1.NoteChannelService/ListChannelModerators) printf '%s\n' "unary" ;;
    tokuly.notes.v1.NoteChannelService/PinChannelNote) printf '%s\n' "unary" ;;
    tokuly.notes.v1.NoteChannelService/UnpinChannelNote) printf '%s\n' "unary" ;;
    tokuly.notes.v1.NoteChannelService/RemoveChannelNote) printf '%s\n' "unary" ;;
    tokuly.notes.v1.NoteChannelService/GetChannelTimeline) printf '%s\n' "unary" ;;
    tokuly.notes.v1.NoteDraftService/SaveDraft) printf '%s\n' "unary" ;;
    tokuly.notes.v1.NoteDraftService/GetDraft) printf '%s\n' "unary" ;;
    tokuly.notes.v1.NoteDraftService/ListDrafts) printf '%s\n' "unary" ;;
    tokuly.notes.v1.NoteDraftService/DeleteDraft) printf '%s\n' "unary" ;;
    tokuly.notes.v1.NoteDraftService/PublishDraft) printf '%s\n' "unary" ;;
    tokuly.notes.v1.NoteListService/CreateList) printf '%s\n' "unary" ;;
    tokuly.notes.v1.NoteListService/UpdateList) printf '%s\n' "unary" ;;
    tokuly.notes.v1.NoteListService/DeleteList) printf '%s\n' "unary" ;;
    tokuly.notes.v1.NoteListService/GetList) printf '%s\n' "unary" ;;
    tokuly.notes.v1.NoteListService/ListLists) printf '%s\n' "unary" ;;
    tokuly.notes.v1.NoteListService/ListFollowedLists) printf '%s\n' "unary" ;;
    tokuly.notes.v1.NoteListService/ListListsContainingMe) printf '%s\n' "unary" ;;
    tokuly.notes.v1.NoteListService/AddListMembers) printf '%s\n' "unary" ;;
    tokuly.notes.v1.NoteListService/RemoveListMembers) printf '%s\n' "unary" ;;
    tokuly.notes.v1.NoteListService/ListListMembers) printf '%s\n' "unary" ;;
    tokuly.notes.v1.NoteListService/LeaveList) printf '%s\n' "unary" ;;
    tokuly.notes.v1.NoteListService/FollowList) printf '%s\n' "unary" ;;
    tokuly.notes.v1.NoteListService/UnfollowList) printf '%s\n' "unary" ;;
    tokuly.notes.v1.NoteListService/GetListTimeline) printf '%s\n' "unary" ;;
    tokuly.notes.v1.NoteMuteService/GetMuteSettings) printf '%s\n' "unary" ;;
    tokuly.notes.v1.NoteMuteService/UpdateMutedWords) printf '%s\n' "unary" ;;
    tokuly.notes.v1.NoteMuteService/MuteThread) printf '%s\n' "unary" ;;
    tokuly.notes.v1.NoteMuteService/UnmuteThread) printf '%s\n' "unary" ;;
    tokuly.notes.v1.NoteMuteService/HideRenotesFrom) printf '%s\n' "unary" ;;
    tokuly.notes.v1.NoteMuteService/ShowRenotesFrom) printf '%s\n' "unary" ;;
    tokuly.notes.v1.NoteService/GetNoteRules) printf '%s\n' "unary" ;;
    tokuly.notes.v1.NoteService/AgreeToNoteRules) printf '%s\n' "unary" ;;
    tokuly.notes.v1.NoteService/CreateNote) printf '%s\n' "unary" ;;
    tokuly.notes.v1.NoteService/DeleteNote) printf '%s\n' "unary" ;;
    tokuly.notes.v1.NoteService/SetNoteVisibility) printf '%s\n' "unary" ;;
    tokuly.notes.v1.NoteService/PinNote) printf '%s\n' "unary" ;;
    tokuly.notes.v1.NoteService/UnpinNote) printf '%s\n' "unary" ;;
    tokuly.notes.v1.NoteService/EditNote) printf '%s\n' "unary" ;;
    tokuly.notes.v1.NoteService/ListNoteEdits) printf '%s\n' "unary" ;;
    tokuly.notes.v1.NoteService/RedraftNote) printf '%s\n' "unary" ;;
    tokuly.notes.v1.NoteService/VotePoll) printf '%s\n' "unary" ;;
    tokuly.notes.v1.NoteService/GetNoteAnalytics) printf '%s\n' "unary" ;;
    tokuly.notes.v1.NoteService/GetNote) printf '%s\n' "unary" ;;
    tokuly.notes.v1.NoteService/BatchGetNotes) printf '%s\n' "unary" ;;
    tokuly.notes.v1.NoteService/GetNoteThread) printf '%s\n' "unary" ;;
    tokuly.notes.v1.NoteService/ListNoteQuotes) printf '%s\n' "unary" ;;
    tokuly.notes.v1.NoteService/RecordNoteViews) printf '%s\n' "unary" ;;
    tokuly.notes.v1.NoteService/LikeNote) printf '%s\n' "unary" ;;
    tokuly.notes.v1.NoteService/UnlikeNote) printf '%s\n' "unary" ;;
    tokuly.notes.v1.NoteService/RenoteNote) printf '%s\n' "unary" ;;
    tokuly.notes.v1.NoteService/UndoRenote) printf '%s\n' "unary" ;;
    tokuly.notes.v1.NoteService/ListNoteLikers) printf '%s\n' "unary" ;;
    tokuly.notes.v1.NoteService/ListNoteRenoters) printf '%s\n' "unary" ;;
    tokuly.notes.v1.NoteService/GetHomeTimeline) printf '%s\n' "unary" ;;
    tokuly.notes.v1.NoteService/GetFollowingTimeline) printf '%s\n' "unary" ;;
    tokuly.notes.v1.NoteService/GetGlobalTimeline) printf '%s\n' "unary" ;;
    tokuly.notes.v1.NoteService/GetUserTimeline) printf '%s\n' "unary" ;;
    tokuly.notes.v1.NoteService/GetHashtagTimeline) printf '%s\n' "unary" ;;
    tokuly.notes.v1.NoteService/GetMentionsTimeline) printf '%s\n' "unary" ;;
    tokuly.notes.v1.NoteService/ListTrendingHashtags) printf '%s\n' "unary" ;;
    tokuly.notes.v1.NoteService/ListTrendingNotes) printf '%s\n' "unary" ;;
    tokuly.notes.v1.NoteService/SearchHashtags) printf '%s\n' "unary" ;;
    tokuly.notes.v1.StoryService/CreateStory) printf '%s\n' "unary" ;;
    tokuly.notes.v1.StoryService/DeleteStory) printf '%s\n' "unary" ;;
    tokuly.notes.v1.StoryService/GetStory) printf '%s\n' "unary" ;;
    tokuly.notes.v1.StoryService/GetStoryTray) printf '%s\n' "unary" ;;
    tokuly.notes.v1.StoryService/ListUserStories) printf '%s\n' "unary" ;;
    tokuly.notes.v1.StoryService/MarkStoryViewed) printf '%s\n' "unary" ;;
    tokuly.notes.v1.StoryService/ListStoryViewers) printf '%s\n' "unary" ;;
    tokuly.notes.v1.StoryService/ReactToStory) printf '%s\n' "unary" ;;
    tokuly.notes.v1.StoryService/RemoveStoryReaction) printf '%s\n' "unary" ;;
    tokuly.notes.v1.StoryService/GetStoryCalendar) printf '%s\n' "unary" ;;
    tokuly.notes.v1.StoryService/ListArchivedStories) printf '%s\n' "unary" ;;
    tokuly.notes.v1.StoryService/CreateHighlight) printf '%s\n' "unary" ;;
    tokuly.notes.v1.StoryService/UpdateHighlight) printf '%s\n' "unary" ;;
    tokuly.notes.v1.StoryService/DeleteHighlight) printf '%s\n' "unary" ;;
    tokuly.notes.v1.StoryService/ReorderHighlights) printf '%s\n' "unary" ;;
    tokuly.notes.v1.StoryService/ListHighlights) printf '%s\n' "unary" ;;
    tokuly.notes.v1.StoryService/GetHighlight) printf '%s\n' "unary" ;;
    tokuly.notify.v1.InboxService/ListNotifications) printf '%s\n' "unary" ;;
    tokuly.notify.v1.InboxService/GetUnreadCount) printf '%s\n' "unary" ;;
    tokuly.notify.v1.InboxService/MarkRead) printf '%s\n' "unary" ;;
    tokuly.notify.v1.InboxService/DeleteNotifications) printf '%s\n' "unary" ;;
    tokuly.notify.v1.InboxService/ClearNotifications) printf '%s\n' "unary" ;;
    tokuly.notify.v1.PreferencesService/GetPreferences) printf '%s\n' "unary" ;;
    tokuly.notify.v1.PreferencesService/UpdatePreferences) printf '%s\n' "unary" ;;
    tokuly.notify.v1.PreferencesService/PausePush) printf '%s\n' "unary" ;;
    tokuly.notify.v1.PreferencesService/ResumePush) printf '%s\n' "unary" ;;
    tokuly.notify.v1.PreferencesService/MuteUser) printf '%s\n' "unary" ;;
    tokuly.notify.v1.PreferencesService/UnmuteUser) printf '%s\n' "unary" ;;
    tokuly.notify.v1.PreferencesService/ListMutedUsers) printf '%s\n' "unary" ;;
    tokuly.notify.v1.PushService/GetPushConfig) printf '%s\n' "unary" ;;
    tokuly.notify.v1.PushService/RegisterDevice) printf '%s\n' "unary" ;;
    tokuly.notify.v1.PushService/UnregisterDevice) printf '%s\n' "unary" ;;
    tokuly.notify.v1.PushService/ListDevices) printf '%s\n' "unary" ;;
    tokuly.notify.v1.PushService/SendTestPush) printf '%s\n' "unary" ;;
    tokuly.plans.v1.AnniversaryService/CreateCountdown) printf '%s\n' "unary" ;;
    tokuly.plans.v1.AnniversaryService/UpdateCountdown) printf '%s\n' "unary" ;;
    tokuly.plans.v1.AnniversaryService/DeleteCountdown) printf '%s\n' "unary" ;;
    tokuly.plans.v1.AnniversaryService/GetCountdown) printf '%s\n' "unary" ;;
    tokuly.plans.v1.AnniversaryService/ListCountdowns) printf '%s\n' "unary" ;;
    tokuly.plans.v1.AnniversaryService/StartFriendshipCounter) printf '%s\n' "unary" ;;
    tokuly.plans.v1.AnniversaryService/InviteCouple) printf '%s\n' "unary" ;;
    tokuly.plans.v1.AnniversaryService/RespondCoupleInvite) printf '%s\n' "unary" ;;
    tokuly.plans.v1.AnniversaryService/UpdateAnniversary) printf '%s\n' "unary" ;;
    tokuly.plans.v1.AnniversaryService/EndAnniversary) printf '%s\n' "unary" ;;
    tokuly.plans.v1.AnniversaryService/ListAnniversaries) printf '%s\n' "unary" ;;
    tokuly.plans.v1.AnniversaryService/ListBirthdays) printf '%s\n' "unary" ;;
    tokuly.plans.v1.AnniversaryService/GetPlansSettings) printf '%s\n' "unary" ;;
    tokuly.plans.v1.AnniversaryService/UpdatePlansSettings) printf '%s\n' "unary" ;;
    tokuly.plans.v1.CalendarService/GetCalendar) printf '%s\n' "unary" ;;
    tokuly.plans.v1.FreeService/SetFreeStatus) printf '%s\n' "unary" ;;
    tokuly.plans.v1.FreeService/ClearFreeStatus) printf '%s\n' "unary" ;;
    tokuly.plans.v1.FreeService/GetFreeStatus) printf '%s\n' "unary" ;;
    tokuly.plans.v1.FreeService/ListFreeFriends) printf '%s\n' "unary" ;;
    tokuly.plans.v1.FreeService/AnswerFreeStatus) printf '%s\n' "unary" ;;
    tokuly.plans.v1.FreeService/ListFreeAnswers) printf '%s\n' "unary" ;;
    tokuly.plans.v1.FreeService/SetFreeAlert) printf '%s\n' "unary" ;;
    tokuly.plans.v1.FreeService/ListFreeAlerts) printf '%s\n' "unary" ;;
    tokuly.plans.v1.PlanService/CreatePlan) printf '%s\n' "unary" ;;
    tokuly.plans.v1.PlanService/GetPlan) printf '%s\n' "unary" ;;
    tokuly.plans.v1.PlanService/UpdatePlan) printf '%s\n' "unary" ;;
    tokuly.plans.v1.PlanService/CancelPlan) printf '%s\n' "unary" ;;
    tokuly.plans.v1.PlanService/ListPlans) printf '%s\n' "unary" ;;
    tokuly.plans.v1.PlanService/InviteToPlan) printf '%s\n' "unary" ;;
    tokuly.plans.v1.PlanService/RemovePlanParticipant) printf '%s\n' "unary" ;;
    tokuly.plans.v1.PlanService/LeavePlan) printf '%s\n' "unary" ;;
    tokuly.plans.v1.PlanService/SetPlanRole) printf '%s\n' "unary" ;;
    tokuly.plans.v1.PlanService/RespondToPlan) printf '%s\n' "unary" ;;
    tokuly.plans.v1.PlanService/AddChecklistItem) printf '%s\n' "unary" ;;
    tokuly.plans.v1.PlanService/UpdateChecklistItem) printf '%s\n' "unary" ;;
    tokuly.plans.v1.PlanService/RemoveChecklistItem) printf '%s\n' "unary" ;;
    tokuly.plans.v1.PlanService/AddExpense) printf '%s\n' "unary" ;;
    tokuly.plans.v1.PlanService/UpdateExpense) printf '%s\n' "unary" ;;
    tokuly.plans.v1.PlanService/RemoveExpense) printf '%s\n' "unary" ;;
    tokuly.plans.v1.PlanService/ListExpenses) printf '%s\n' "unary" ;;
    tokuly.plans.v1.PlanService/GetSplit) printf '%s\n' "unary" ;;
    tokuly.plans.v1.PlanService/SettleTransfer) printf '%s\n' "unary" ;;
    tokuly.plans.v1.PlanService/RemoveSettlement) printf '%s\n' "unary" ;;
    tokuly.plans.v1.PollService/CreatePoll) printf '%s\n' "unary" ;;
    tokuly.plans.v1.PollService/GetPoll) printf '%s\n' "unary" ;;
    tokuly.plans.v1.PollService/UpdatePoll) printf '%s\n' "unary" ;;
    tokuly.plans.v1.PollService/ListPolls) printf '%s\n' "unary" ;;
    tokuly.plans.v1.PollService/InviteToPoll) printf '%s\n' "unary" ;;
    tokuly.plans.v1.PollService/AnswerPoll) printf '%s\n' "unary" ;;
    tokuly.plans.v1.PollService/ClosePoll) printf '%s\n' "unary" ;;
    tokuly.plans.v1.PollService/ReopenPoll) printf '%s\n' "unary" ;;
    tokuly.plans.v1.PollService/FinalizePoll) printf '%s\n' "unary" ;;
    tokuly.plans.v1.PollService/DeletePoll) printf '%s\n' "unary" ;;
    tokuly.plans.v1.PollService/LeavePoll) printf '%s\n' "unary" ;;
    tokuly.plans.v1.PollService/RemovePollParticipant) printf '%s\n' "unary" ;;
    tokuly.plans.v1.PollService/RemindPollParticipants) printf '%s\n' "unary" ;;
    tokuly.quest.v1.BadgeService/ListBadgeCatalog) printf '%s\n' "unary" ;;
    tokuly.quest.v1.BadgeService/GetBadge) printf '%s\n' "unary" ;;
    tokuly.quest.v1.BadgeService/ListUserBadges) printf '%s\n' "unary" ;;
    tokuly.quest.v1.BadgeService/SetShowcase) printf '%s\n' "unary" ;;
    tokuly.quest.v1.BadgeService/SetTitle) printf '%s\n' "unary" ;;
    tokuly.quest.v1.LeaderboardService/ListLeaderboards) printf '%s\n' "unary" ;;
    tokuly.quest.v1.LeaderboardService/GetLeaderboard) printf '%s\n' "unary" ;;
    tokuly.quest.v1.LeaderboardService/GetSeason) printf '%s\n' "unary" ;;
    tokuly.quest.v1.LeaderboardService/ListSeasonResults) printf '%s\n' "unary" ;;
    tokuly.quest.v1.MissionService/ListMissions) printf '%s\n' "unary" ;;
    tokuly.quest.v1.MissionService/ClaimMission) printf '%s\n' "unary" ;;
    tokuly.quest.v1.MissionService/RerollMission) printf '%s\n' "unary" ;;
    tokuly.quest.v1.QuestAdminService/AwardBadge) printf '%s\n' "unary" ;;
    tokuly.quest.v1.QuestAdminService/RevokeBadge) printf '%s\n' "unary" ;;
    tokuly.quest.v1.QuestAdminService/ListBadgeActions) printf '%s\n' "unary" ;;
    tokuly.quest.v1.QuestService/GetProgress) printf '%s\n' "unary" ;;
    tokuly.quest.v1.QuestService/ListXpHistory) printf '%s\n' "unary" ;;
    tokuly.quest.v1.QuestService/ListEarningRules) printf '%s\n' "unary" ;;
    tokuly.quest.v1.QuestService/GetProfile) printf '%s\n' "unary" ;;
    tokuly.quest.v1.QuestService/GetPreferences) printf '%s\n' "unary" ;;
    tokuly.quest.v1.QuestService/UpdatePreferences) printf '%s\n' "unary" ;;
    tokuly.quest.v1.StreakService/ListStreaks) printf '%s\n' "unary" ;;
    tokuly.quest.v1.StreakService/GetStreak) printf '%s\n' "unary" ;;
    tokuly.quest.v1.StreakService/RestoreStreak) printf '%s\n' "unary" ;;
    tokuly.realtime.v1.RealtimeService/GetEndpoints) printf '%s\n' "unary" ;;
    tokuly.school.v1.AssignmentService/ListAssignments) printf '%s\n' "unary" ;;
    tokuly.school.v1.AssignmentService/CreateAssignment) printf '%s\n' "unary" ;;
    tokuly.school.v1.AssignmentService/UpdateAssignment) printf '%s\n' "unary" ;;
    tokuly.school.v1.AssignmentService/DeleteAssignment) printf '%s\n' "unary" ;;
    tokuly.school.v1.ExamService/ListExams) printf '%s\n' "unary" ;;
    tokuly.school.v1.ExamService/GetExam) printf '%s\n' "unary" ;;
    tokuly.school.v1.ExamService/CreateExam) printf '%s\n' "unary" ;;
    tokuly.school.v1.ExamService/UpdateExam) printf '%s\n' "unary" ;;
    tokuly.school.v1.ExamService/DeleteExam) printf '%s\n' "unary" ;;
    tokuly.school.v1.ExamService/PutExamSubject) printf '%s\n' "unary" ;;
    tokuly.school.v1.ExamService/DeleteExamSubject) printf '%s\n' "unary" ;;
    tokuly.school.v1.ExamService/SetExamResult) printf '%s\n' "unary" ;;
    tokuly.school.v1.SchoolService/GetSchoolSettings) printf '%s\n' "unary" ;;
    tokuly.school.v1.SchoolService/UpdateSchoolSettings) printf '%s\n' "unary" ;;
    tokuly.school.v1.StudyRoomService/CreateStudyRoom) printf '%s\n' "unary" ;;
    tokuly.school.v1.StudyRoomService/GetStudyRoom) printf '%s\n' "unary" ;;
    tokuly.school.v1.StudyRoomService/UpdateStudyRoom) printf '%s\n' "unary" ;;
    tokuly.school.v1.StudyRoomService/CloseStudyRoom) printf '%s\n' "unary" ;;
    tokuly.school.v1.StudyRoomService/ListStudyRooms) printf '%s\n' "unary" ;;
    tokuly.school.v1.StudyRoomService/JoinStudyRoom) printf '%s\n' "unary" ;;
    tokuly.school.v1.StudyRoomService/LeaveStudyRoom) printf '%s\n' "unary" ;;
    tokuly.school.v1.StudyRoomService/SetStudyRoomSubject) printf '%s\n' "unary" ;;
    tokuly.school.v1.StudyRoomService/ControlStudyRoomTimer) printf '%s\n' "unary" ;;
    tokuly.school.v1.StudyRoomService/SendStudyRoomReaction) printf '%s\n' "unary" ;;
    tokuly.school.v1.StudyRoomService/InviteToStudyRoom) printf '%s\n' "unary" ;;
    tokuly.school.v1.StudyRoomService/UninviteFromStudyRoom) printf '%s\n' "unary" ;;
    tokuly.school.v1.StudyRoomService/RemoveStudyRoomMember) printf '%s\n' "unary" ;;
    tokuly.school.v1.StudyService/StartStudySession) printf '%s\n' "unary" ;;
    tokuly.school.v1.StudyService/PauseStudySession) printf '%s\n' "unary" ;;
    tokuly.school.v1.StudyService/ResumeStudySession) printf '%s\n' "unary" ;;
    tokuly.school.v1.StudyService/StopStudySession) printf '%s\n' "unary" ;;
    tokuly.school.v1.StudyService/HeartbeatStudySession) printf '%s\n' "unary" ;;
    tokuly.school.v1.StudyService/SkipStudyPhase) printf '%s\n' "unary" ;;
    tokuly.school.v1.StudyService/GetCurrentStudySession) printf '%s\n' "unary" ;;
    tokuly.school.v1.StudyService/LogStudySession) printf '%s\n' "unary" ;;
    tokuly.school.v1.StudyService/UpdateStudySession) printf '%s\n' "unary" ;;
    tokuly.school.v1.StudyService/DeleteStudySession) printf '%s\n' "unary" ;;
    tokuly.school.v1.StudyService/ListStudySessions) printf '%s\n' "unary" ;;
    tokuly.school.v1.StudyService/GetStudySummary) printf '%s\n' "unary" ;;
    tokuly.school.v1.StudyService/GetStudyProgress) printf '%s\n' "unary" ;;
    tokuly.school.v1.StudyService/GetStudyHeatmap) printf '%s\n' "unary" ;;
    tokuly.school.v1.StudyService/ListStudyingFriends) printf '%s\n' "unary" ;;
    tokuly.school.v1.StudyService/GetStudyRanking) printf '%s\n' "unary" ;;
    tokuly.school.v1.StudyService/CheerStudy) printf '%s\n' "unary" ;;
    tokuly.school.v1.StudyService/ListStudyCheers) printf '%s\n' "unary" ;;
    tokuly.school.v1.TimetableService/ListLayoutPresets) printf '%s\n' "unary" ;;
    tokuly.school.v1.TimetableService/ListSubjects) printf '%s\n' "unary" ;;
    tokuly.school.v1.TimetableService/CreateSubject) printf '%s\n' "unary" ;;
    tokuly.school.v1.TimetableService/UpdateSubject) printf '%s\n' "unary" ;;
    tokuly.school.v1.TimetableService/DeleteSubject) printf '%s\n' "unary" ;;
    tokuly.school.v1.TimetableService/ListTerms) printf '%s\n' "unary" ;;
    tokuly.school.v1.TimetableService/GetTerm) printf '%s\n' "unary" ;;
    tokuly.school.v1.TimetableService/CreateTerm) printf '%s\n' "unary" ;;
    tokuly.school.v1.TimetableService/UpdateTerm) printf '%s\n' "unary" ;;
    tokuly.school.v1.TimetableService/DeleteTerm) printf '%s\n' "unary" ;;
    tokuly.school.v1.TimetableService/PutTimetableEntries) printf '%s\n' "unary" ;;
    tokuly.school.v1.TimetableService/DeleteTimetableEntries) printf '%s\n' "unary" ;;
    tokuly.school.v1.TimetableService/CreateTimetableChange) printf '%s\n' "unary" ;;
    tokuly.school.v1.TimetableService/DeleteTimetableChange) printf '%s\n' "unary" ;;
    tokuly.school.v1.TimetableService/CreateDayOverride) printf '%s\n' "unary" ;;
    tokuly.school.v1.TimetableService/DeleteDayOverride) printf '%s\n' "unary" ;;
    tokuly.school.v1.TimetableService/GetDay) printf '%s\n' "unary" ;;
    tokuly.school.v1.TimetableService/ListDays) printf '%s\n' "unary" ;;
    tokuly.school.v1.TimetableService/GetNow) printf '%s\n' "unary" ;;
    tokuly.school.v1.TimetableService/ListFriendTimetables) printf '%s\n' "unary" ;;
    tokuly.school.v1.TimetableService/GetFriendTimetable) printf '%s\n' "unary" ;;
    tokuly.school.v1.TimetableService/CopyFriendTimetable) printf '%s\n' "unary" ;;
    tokuly.school.v1.TimetableService/FindCommonFreePeriods) printf '%s\n' "unary" ;;
    tokuly.search.v1.SearchAdminService/GetIndexStats) printf '%s\n' "unary" ;;
    tokuly.search.v1.SearchAdminService/Reindex) printf '%s\n' "unary" ;;
    tokuly.search.v1.SearchAdminService/DeleteDocument) printf '%s\n' "unary" ;;
    tokuly.search.v1.SearchAdminService/ListBlockedTerms) printf '%s\n' "unary" ;;
    tokuly.search.v1.SearchAdminService/AddBlockedTerm) printf '%s\n' "unary" ;;
    tokuly.search.v1.SearchAdminService/RemoveBlockedTerm) printf '%s\n' "unary" ;;
    tokuly.search.v1.SearchAdminService/ListSynonymGroups) printf '%s\n' "unary" ;;
    tokuly.search.v1.SearchAdminService/SaveSynonymGroup) printf '%s\n' "unary" ;;
    tokuly.search.v1.SearchAdminService/DeleteSynonymGroup) printf '%s\n' "unary" ;;
    tokuly.search.v1.SearchService/Search) printf '%s\n' "unary" ;;
    tokuly.search.v1.SearchService/Suggest) printf '%s\n' "unary" ;;
    tokuly.search.v1.SearchService/GetTrending) printf '%s\n' "unary" ;;
    tokuly.search.v1.SearchService/ListRecentSearches) printf '%s\n' "unary" ;;
    tokuly.search.v1.SearchService/DeleteRecentSearch) printf '%s\n' "unary" ;;
    tokuly.search.v1.SearchService/ClearRecentSearches) printf '%s\n' "unary" ;;
    tokuly.search.v1.SearchService/SetHistoryPaused) printf '%s\n' "unary" ;;
    tokuly.shorts.v1.ShortAnalyticsService/GetShortAnalytics) printf '%s\n' "unary" ;;
    tokuly.shorts.v1.ShortAnalyticsService/GetChannelShortsAnalytics) printf '%s\n' "unary" ;;
    tokuly.shorts.v1.ShortDiscoveryService/ListChannelShorts) printf '%s\n' "unary" ;;
    tokuly.shorts.v1.ShortDiscoveryService/ListUserShorts) printf '%s\n' "unary" ;;
    tokuly.shorts.v1.ShortDiscoveryService/GetHashtag) printf '%s\n' "unary" ;;
    tokuly.shorts.v1.ShortDiscoveryService/ListHashtagShorts) printf '%s\n' "unary" ;;
    tokuly.shorts.v1.ShortDiscoveryService/ListTrendingHashtags) printf '%s\n' "unary" ;;
    tokuly.shorts.v1.ShortDiscoveryService/SuggestHashtags) printf '%s\n' "unary" ;;
    tokuly.shorts.v1.ShortDiscoveryService/GetSound) printf '%s\n' "unary" ;;
    tokuly.shorts.v1.ShortDiscoveryService/ListSoundShorts) printf '%s\n' "unary" ;;
    tokuly.shorts.v1.ShortDiscoveryService/SuggestSounds) printf '%s\n' "unary" ;;
    tokuly.shorts.v1.ShortFeedService/GetForYouFeed) printf '%s\n' "unary" ;;
    tokuly.shorts.v1.ShortFeedService/GetFollowingFeed) printf '%s\n' "unary" ;;
    tokuly.shorts.v1.ShortFeedService/GetFriendsFeed) printf '%s\n' "unary" ;;
    tokuly.shorts.v1.ShortFeedService/ReportPlayback) printf '%s\n' "unary" ;;
    tokuly.shorts.v1.ShortFeedService/MarkNotInterested) printf '%s\n' "unary" ;;
    tokuly.shorts.v1.ShortFeedService/UndoNotInterested) printf '%s\n' "unary" ;;
    tokuly.shorts.v1.ShortService/CreateShort) printf '%s\n' "unary" ;;
    tokuly.shorts.v1.ShortService/UpdateShort) printf '%s\n' "unary" ;;
    tokuly.shorts.v1.ShortService/DeleteShort) printf '%s\n' "unary" ;;
    tokuly.shorts.v1.ShortService/GetShort) printf '%s\n' "unary" ;;
    tokuly.shorts.v1.ShortService/BatchGetShorts) printf '%s\n' "unary" ;;
    tokuly.shorts.v1.ShortService/ListMyShorts) printf '%s\n' "unary" ;;
    tokuly.shorts.v1.ShortService/PinShort) printf '%s\n' "unary" ;;
    tokuly.shorts.v1.ShortService/UnpinShort) printf '%s\n' "unary" ;;
    tokuly.shorts.v1.ShortService/SaveShort) printf '%s\n' "unary" ;;
    tokuly.shorts.v1.ShortService/UnsaveShort) printf '%s\n' "unary" ;;
    tokuly.shorts.v1.ShortService/ListSavedShorts) printf '%s\n' "unary" ;;
    tokuly.shorts.v1.ShortService/ListLikedShorts) printf '%s\n' "unary" ;;
    tokuly.shorts.v1.ShortService/ShareShort) printf '%s\n' "unary" ;;
    tokuly.shorts.v1.ShortService/ListRemixes) printf '%s\n' "unary" ;;
    tokuly.social.v1.CircleService/ListCircles) printf '%s\n' "unary" ;;
    tokuly.social.v1.CircleService/GetCircle) printf '%s\n' "unary" ;;
    tokuly.social.v1.CircleService/CreateCircle) printf '%s\n' "unary" ;;
    tokuly.social.v1.CircleService/UpdateCircle) printf '%s\n' "unary" ;;
    tokuly.social.v1.CircleService/DeleteCircle) printf '%s\n' "unary" ;;
    tokuly.social.v1.CircleService/ReorderCircles) printf '%s\n' "unary" ;;
    tokuly.social.v1.CircleService/AddCircleMembers) printf '%s\n' "unary" ;;
    tokuly.social.v1.CircleService/RemoveCircleMembers) printf '%s\n' "unary" ;;
    tokuly.social.v1.CircleService/ListCircleMembers) printf '%s\n' "unary" ;;
    tokuly.social.v1.CircleService/ListCircleCandidates) printf '%s\n' "unary" ;;
    tokuly.social.v1.FollowService/Follow) printf '%s\n' "unary" ;;
    tokuly.social.v1.FollowService/Unfollow) printf '%s\n' "unary" ;;
    tokuly.social.v1.FollowService/RemoveFollower) printf '%s\n' "unary" ;;
    tokuly.social.v1.FollowService/ListFollowRequests) printf '%s\n' "unary" ;;
    tokuly.social.v1.FollowService/RespondFollowRequest) printf '%s\n' "unary" ;;
    tokuly.social.v1.FollowService/CancelFollowRequest) printf '%s\n' "unary" ;;
    tokuly.social.v1.FollowService/ListFollows) printf '%s\n' "unary" ;;
    tokuly.social.v1.FollowService/GetFollowSummary) printf '%s\n' "unary" ;;
    tokuly.social.v1.FollowService/UpdateFollowPrefs) printf '%s\n' "unary" ;;
    tokuly.social.v1.FollowService/GetFollowSettings) printf '%s\n' "unary" ;;
    tokuly.social.v1.FollowService/UpdateFollowSettings) printf '%s\n' "unary" ;;
    tokuly.social.v1.FollowService/ListFollowSuggestions) printf '%s\n' "unary" ;;
    tokuly.social.v1.FollowService/DismissFollowSuggestion) printf '%s\n' "unary" ;;
    tokuly.social.v1.FriendService/SendFriendRequest) printf '%s\n' "unary" ;;
    tokuly.social.v1.FriendService/CancelFriendRequest) printf '%s\n' "unary" ;;
    tokuly.social.v1.FriendService/RespondFriendRequest) printf '%s\n' "unary" ;;
    tokuly.social.v1.FriendService/ListFriendRequests) printf '%s\n' "unary" ;;
    tokuly.social.v1.FriendService/ListFriends) printf '%s\n' "unary" ;;
    tokuly.social.v1.FriendService/RemoveFriend) printf '%s\n' "unary" ;;
    tokuly.social.v1.FriendService/GetFriendship) printf '%s\n' "unary" ;;
    tokuly.social.v1.FriendService/UpdateFriendPrefs) printf '%s\n' "unary" ;;
    tokuly.social.v1.FriendService/ListBestFriends) printf '%s\n' "unary" ;;
    tokuly.social.v1.FriendService/ListSuggestions) printf '%s\n' "unary" ;;
    tokuly.social.v1.FriendService/DismissSuggestion) printf '%s\n' "unary" ;;
    tokuly.social.v1.FriendService/MatchContacts) printf '%s\n' "unary" ;;
    tokuly.social.v1.FriendService/BlockUser) printf '%s\n' "unary" ;;
    tokuly.social.v1.FriendService/UnblockUser) printf '%s\n' "unary" ;;
    tokuly.social.v1.FriendService/ListBlockedUsers) printf '%s\n' "unary" ;;
    tokuly.social.v1.FriendService/GetMyInvite) printf '%s\n' "unary" ;;
    tokuly.social.v1.FriendService/ResetMyInvite) printf '%s\n' "unary" ;;
    tokuly.social.v1.FriendService/ResolveInvite) printf '%s\n' "unary" ;;
    tokuly.social.v1.FriendService/ListIntros) printf '%s\n' "unary" ;;
    tokuly.social.v1.FriendService/DiscoverNearby) printf '%s\n' "server_streaming" ;;
    tokuly.social.v1.InteractionService/Bump) printf '%s\n' "unary" ;;
    tokuly.social.v1.InteractionService/ListBumps) printf '%s\n' "unary" ;;
    tokuly.social.v1.InteractionService/Buzz) printf '%s\n' "unary" ;;
    tokuly.social.v1.InteractionService/Knock) printf '%s\n' "unary" ;;
    tokuly.social.v1.InteractionService/SendMapReaction) printf '%s\n' "unary" ;;
    tokuly.social.v1.InteractionService/ListPendingMapReactions) printf '%s\n' "unary" ;;
    tokuly.social.v1.InteractionService/AckMapReactions) printf '%s\n' "unary" ;;
    tokuly.social.v1.InteractionService/RecordMapView) printf '%s\n' "unary" ;;
    tokuly.social.v1.InteractionService/GetMapViews) printf '%s\n' "unary" ;;
    tokuly.spaces.v1.HangoutService/CreateHangout) printf '%s\n' "unary" ;;
    tokuly.spaces.v1.HangoutService/UpdateHangout) printf '%s\n' "unary" ;;
    tokuly.spaces.v1.HangoutService/DeleteHangout) printf '%s\n' "unary" ;;
    tokuly.spaces.v1.HangoutService/GetHangout) printf '%s\n' "unary" ;;
    tokuly.spaces.v1.HangoutService/ListHangouts) printf '%s\n' "unary" ;;
    tokuly.spaces.v1.HangoutService/InviteToHangout) printf '%s\n' "unary" ;;
    tokuly.spaces.v1.HangoutService/RespondToHangoutInvite) printf '%s\n' "unary" ;;
    tokuly.spaces.v1.HangoutService/RemoveHangoutMember) printf '%s\n' "unary" ;;
    tokuly.spaces.v1.HangoutService/QuitHangout) printf '%s\n' "unary" ;;
    tokuly.spaces.v1.HangoutService/TransferHangout) printf '%s\n' "unary" ;;
    tokuly.spaces.v1.HangoutService/SetHangoutMuted) printf '%s\n' "unary" ;;
    tokuly.spaces.v1.HangoutService/JoinHangout) printf '%s\n' "unary" ;;
    tokuly.spaces.v1.HangoutService/LeaveHangout) printf '%s\n' "unary" ;;
    tokuly.spaces.v1.SpaceService/GetSpacesConfig) printf '%s\n' "unary" ;;
    tokuly.spaces.v1.SpaceService/CreateSpace) printf '%s\n' "unary" ;;
    tokuly.spaces.v1.SpaceService/UpdateSpace) printf '%s\n' "unary" ;;
    tokuly.spaces.v1.SpaceService/StartSpace) printf '%s\n' "unary" ;;
    tokuly.spaces.v1.SpaceService/CancelSpace) printf '%s\n' "unary" ;;
    tokuly.spaces.v1.SpaceService/EndSpace) printf '%s\n' "unary" ;;
    tokuly.spaces.v1.SpaceService/DeleteSpace) printf '%s\n' "unary" ;;
    tokuly.spaces.v1.SpaceService/GetSpace) printf '%s\n' "unary" ;;
    tokuly.spaces.v1.SpaceService/JoinSpace) printf '%s\n' "unary" ;;
    tokuly.spaces.v1.SpaceService/LeaveSpace) printf '%s\n' "unary" ;;
    tokuly.spaces.v1.SpaceService/ListParticipants) printf '%s\n' "unary" ;;
    tokuly.spaces.v1.SpaceService/SetHandRaised) printf '%s\n' "unary" ;;
    tokuly.spaces.v1.SpaceService/InviteToStage) printf '%s\n' "unary" ;;
    tokuly.spaces.v1.SpaceService/RespondToStageInvite) printf '%s\n' "unary" ;;
    tokuly.spaces.v1.SpaceService/MoveToAudience) printf '%s\n' "unary" ;;
    tokuly.spaces.v1.SpaceService/SetCohost) printf '%s\n' "unary" ;;
    tokuly.spaces.v1.SpaceService/TransferHost) printf '%s\n' "unary" ;;
    tokuly.spaces.v1.SpaceService/MuteSpeaker) printf '%s\n' "unary" ;;
    tokuly.spaces.v1.SpaceService/RemoveParticipant) printf '%s\n' "unary" ;;
    tokuly.spaces.v1.SpaceService/UnbanUser) printf '%s\n' "unary" ;;
    tokuly.spaces.v1.SpaceService/ListBans) printf '%s\n' "unary" ;;
    tokuly.spaces.v1.SpaceService/SendReaction) printf '%s\n' "unary" ;;
    tokuly.spaces.v1.SpaceService/SetPin) printf '%s\n' "unary" ;;
    tokuly.spaces.v1.SpaceService/InviteToSpace) printf '%s\n' "unary" ;;
    tokuly.spaces.v1.SpaceService/RevokeSpaceInvite) printf '%s\n' "unary" ;;
    tokuly.spaces.v1.SpaceService/ListSpaceInvites) printf '%s\n' "unary" ;;
    tokuly.spaces.v1.SpaceService/SetReminder) printf '%s\n' "unary" ;;
    tokuly.spaces.v1.SpaceService/ListLiveSpaces) printf '%s\n' "unary" ;;
    tokuly.spaces.v1.SpaceService/ListUpcomingSpaces) printf '%s\n' "unary" ;;
    tokuly.spaces.v1.SpaceService/ListMySpaces) printf '%s\n' "unary" ;;
    tokuly.spaces.v1.SpaceService/ListPopularTags) printf '%s\n' "unary" ;;
    tokuly.spaces.v1.SpaceService/ListFriendsInRooms) printf '%s\n' "unary" ;;
    tokuly.stamp.v1.StampLibraryService/GetLibrary) printf '%s\n' "unary" ;;
    tokuly.stamp.v1.StampLibraryService/ListInstalledPacks) printf '%s\n' "unary" ;;
    tokuly.stamp.v1.StampLibraryService/InstallPack) printf '%s\n' "unary" ;;
    tokuly.stamp.v1.StampLibraryService/UninstallPack) printf '%s\n' "unary" ;;
    tokuly.stamp.v1.StampLibraryService/ReorderInstalledPacks) printf '%s\n' "unary" ;;
    tokuly.stamp.v1.StampLibraryService/PurchasePack) printf '%s\n' "unary" ;;
    tokuly.stamp.v1.StampLibraryService/ListPurchasedPacks) printf '%s\n' "unary" ;;
    tokuly.stamp.v1.StampLibraryService/ListFavoriteStamps) printf '%s\n' "unary" ;;
    tokuly.stamp.v1.StampLibraryService/FavoriteStamp) printf '%s\n' "unary" ;;
    tokuly.stamp.v1.StampLibraryService/UnfavoriteStamp) printf '%s\n' "unary" ;;
    tokuly.stamp.v1.StampLibraryService/ListRecentStamps) printf '%s\n' "unary" ;;
    tokuly.stamp.v1.StampLibraryService/ClearRecentStamps) printf '%s\n' "unary" ;;
    tokuly.stamp.v1.StampLibraryService/SaveStamp) printf '%s\n' "unary" ;;
    tokuly.stamp.v1.StampLibraryService/CutOutSubject) printf '%s\n' "unary" ;;
    tokuly.stamp.v1.StampLibraryService/CreatePersonalStamp) printf '%s\n' "unary" ;;
    tokuly.stamp.v1.StampLibraryService/ListPersonalStamps) printf '%s\n' "unary" ;;
    tokuly.stamp.v1.StampLibraryService/UpdatePersonalStamp) printf '%s\n' "unary" ;;
    tokuly.stamp.v1.StampLibraryService/DeletePersonalStamp) printf '%s\n' "unary" ;;
    tokuly.stamp.v1.StampLibraryService/ReorderPersonalStamps) printf '%s\n' "unary" ;;
    tokuly.stamp.v1.StampLibraryService/SearchLibraryStamps) printf '%s\n' "unary" ;;
    tokuly.stamp.v1.StampLibraryService/ListUsageLog) printf '%s\n' "unary" ;;
    tokuly.stamp.v1.StampReviewService/ListReviewQueue) printf '%s\n' "unary" ;;
    tokuly.stamp.v1.StampReviewService/ApprovePack) printf '%s\n' "unary" ;;
    tokuly.stamp.v1.StampReviewService/RejectPack) printf '%s\n' "unary" ;;
    tokuly.stamp.v1.StampReviewService/SetCreatorTrusted) printf '%s\n' "unary" ;;
    tokuly.stamp.v1.StampReviewService/GetCreatorTrusted) printf '%s\n' "unary" ;;
    tokuly.stamp.v1.StampReviewService/SetPackFeatured) printf '%s\n' "unary" ;;
    tokuly.stamp.v1.StampStoreService/GetStoreHome) printf '%s\n' "unary" ;;
    tokuly.stamp.v1.StampStoreService/ListStorePacks) printf '%s\n' "unary" ;;
    tokuly.stamp.v1.StampStoreService/SearchPacks) printf '%s\n' "unary" ;;
    tokuly.stamp.v1.StampStoreService/ListPopularTags) printf '%s\n' "unary" ;;
    tokuly.stamp.v1.StampStoreService/ListCreatorPacks) printf '%s\n' "unary" ;;
    tokuly.stamp.v1.StampStoreService/GetPack) printf '%s\n' "unary" ;;
    tokuly.stamp.v1.StampStoreService/GetStamp) printf '%s\n' "unary" ;;
    tokuly.stamp.v1.StampStudioService/GetCreatorProfile) printf '%s\n' "unary" ;;
    tokuly.stamp.v1.StampStudioService/ListMyPacks) printf '%s\n' "unary" ;;
    tokuly.stamp.v1.StampStudioService/CreatePack) printf '%s\n' "unary" ;;
    tokuly.stamp.v1.StampStudioService/UpdatePack) printf '%s\n' "unary" ;;
    tokuly.stamp.v1.StampStudioService/DeletePack) printf '%s\n' "unary" ;;
    tokuly.stamp.v1.StampStudioService/AddStamps) printf '%s\n' "unary" ;;
    tokuly.stamp.v1.StampStudioService/UpdateStamp) printf '%s\n' "unary" ;;
    tokuly.stamp.v1.StampStudioService/RemoveStamp) printf '%s\n' "unary" ;;
    tokuly.stamp.v1.StampStudioService/ReorderStamps) printf '%s\n' "unary" ;;
    tokuly.stamp.v1.StampStudioService/SubmitPack) printf '%s\n' "unary" ;;
    tokuly.stamp.v1.StampStudioService/UnpublishPack) printf '%s\n' "unary" ;;
    tokuly.stamp.v1.StampStudioService/GetPackStats) printf '%s\n' "unary" ;;
    tokuly.video.v1.ChannelService/CreateChannel) printf '%s\n' "unary" ;;
    tokuly.video.v1.ChannelService/UpdateChannel) printf '%s\n' "unary" ;;
    tokuly.video.v1.ChannelService/DeleteChannel) printf '%s\n' "unary" ;;
    tokuly.video.v1.ChannelService/ListMyChannels) printf '%s\n' "unary" ;;
    tokuly.video.v1.ChannelService/SetDefaultChannel) printf '%s\n' "unary" ;;
    tokuly.video.v1.ChannelService/CheckChannelHandle) printf '%s\n' "unary" ;;
    tokuly.video.v1.ChannelService/GetChannel) printf '%s\n' "unary" ;;
    tokuly.video.v1.ChannelService/GetChannelPage) printf '%s\n' "unary" ;;
    tokuly.video.v1.ChannelService/ListChannelVideos) printf '%s\n' "unary" ;;
    tokuly.video.v1.ChannelService/Subscribe) printf '%s\n' "unary" ;;
    tokuly.video.v1.ChannelService/Unsubscribe) printf '%s\n' "unary" ;;
    tokuly.video.v1.ChannelService/ListSubscriptions) printf '%s\n' "unary" ;;
    tokuly.video.v1.ChannelService/ListSubscribers) printf '%s\n' "unary" ;;
    tokuly.video.v1.ChannelService/ListRecommendedChannels) printf '%s\n' "unary" ;;
    tokuly.video.v1.PlaybackService/StartPlayback) printf '%s\n' "unary" ;;
    tokuly.video.v1.PlaybackService/ReportPlayback) printf '%s\n' "unary" ;;
    tokuly.video.v1.PlaybackService/ListWatchHistory) printf '%s\n' "unary" ;;
    tokuly.video.v1.PlaybackService/RemoveWatchHistoryItem) printf '%s\n' "unary" ;;
    tokuly.video.v1.PlaybackService/ClearWatchHistory) printf '%s\n' "unary" ;;
    tokuly.video.v1.PlaybackService/GetWatchHistorySettings) printf '%s\n' "unary" ;;
    tokuly.video.v1.PlaybackService/SetWatchHistoryPaused) printf '%s\n' "unary" ;;
    tokuly.video.v1.PlaylistService/CreatePlaylist) printf '%s\n' "unary" ;;
    tokuly.video.v1.PlaylistService/UpdatePlaylist) printf '%s\n' "unary" ;;
    tokuly.video.v1.PlaylistService/DeletePlaylist) printf '%s\n' "unary" ;;
    tokuly.video.v1.PlaylistService/GetPlaylist) printf '%s\n' "unary" ;;
    tokuly.video.v1.PlaylistService/ListMyPlaylists) printf '%s\n' "unary" ;;
    tokuly.video.v1.PlaylistService/ListChannelPlaylists) printf '%s\n' "unary" ;;
    tokuly.video.v1.PlaylistService/ListPlaylistItems) printf '%s\n' "unary" ;;
    tokuly.video.v1.PlaylistService/AddPlaylistItem) printf '%s\n' "unary" ;;
    tokuly.video.v1.PlaylistService/RemovePlaylistItem) printf '%s\n' "unary" ;;
    tokuly.video.v1.PlaylistService/MovePlaylistItem) printf '%s\n' "unary" ;;
    tokuly.video.v1.StudioAnalyticsService/GetChannelAnalytics) printf '%s\n' "unary" ;;
    tokuly.video.v1.StudioAnalyticsService/GetVideoAnalytics) printf '%s\n' "unary" ;;
    tokuly.video.v1.StudioAnalyticsService/GetRealtimeAnalytics) printf '%s\n' "unary" ;;
    tokuly.video.v1.VideoFeedService/GetHomeFeed) printf '%s\n' "unary" ;;
    tokuly.video.v1.VideoFeedService/GetSubscriptionsFeed) printf '%s\n' "unary" ;;
    tokuly.video.v1.VideoFeedService/ListTrending) printf '%s\n' "unary" ;;
    tokuly.video.v1.VideoFeedService/ListRelatedVideos) printf '%s\n' "unary" ;;
    tokuly.video.v1.VideoFeedService/MarkNotInterested) printf '%s\n' "unary" ;;
    tokuly.video.v1.VideoFeedService/UndoNotInterested) printf '%s\n' "unary" ;;
    tokuly.video.v1.VideoService/CreateVideo) printf '%s\n' "unary" ;;
    tokuly.video.v1.VideoService/UpdateVideo) printf '%s\n' "unary" ;;
    tokuly.video.v1.VideoService/PublishVideo) printf '%s\n' "unary" ;;
    tokuly.video.v1.VideoService/UnpublishVideo) printf '%s\n' "unary" ;;
    tokuly.video.v1.VideoService/DeleteVideo) printf '%s\n' "unary" ;;
    tokuly.video.v1.VideoService/GetVideo) printf '%s\n' "unary" ;;
    tokuly.video.v1.VideoService/BatchGetVideos) printf '%s\n' "unary" ;;
    tokuly.video.v1.VideoService/ListStudioVideos) printf '%s\n' "unary" ;;
    tokuly.video.v1.VideoService/RateVideo) printf '%s\n' "unary" ;;
    tokuly.video.v1.VideoService/SuggestGames) printf '%s\n' "unary" ;;
    tokuly.video.v1.VideoService/AddSubtitle) printf '%s\n' "unary" ;;
    tokuly.video.v1.VideoService/UpdateSubtitle) printf '%s\n' "unary" ;;
    tokuly.video.v1.VideoService/DeleteSubtitle) printf '%s\n' "unary" ;;
    tokuly.video.v1.VideoService/ListSubtitles) printf '%s\n' "unary" ;;
    tokuly.video.v1.WatchPartyService/CreateParty) printf '%s\n' "unary" ;;
    tokuly.video.v1.WatchPartyService/PreviewParty) printf '%s\n' "unary" ;;
    tokuly.video.v1.WatchPartyService/JoinParty) printf '%s\n' "unary" ;;
    tokuly.video.v1.WatchPartyService/GetParty) printf '%s\n' "unary" ;;
    tokuly.video.v1.WatchPartyService/HeartbeatParty) printf '%s\n' "unary" ;;
    tokuly.video.v1.WatchPartyService/LeaveParty) printf '%s\n' "unary" ;;
    tokuly.video.v1.WatchPartyService/SetPartyPlayback) printf '%s\n' "unary" ;;
    tokuly.video.v1.WatchPartyService/SetPartyVideo) printf '%s\n' "unary" ;;
    tokuly.video.v1.WatchPartyService/SetPartyMemberRole) printf '%s\n' "unary" ;;
    tokuly.video.v1.WatchPartyService/RemovePartyMember) printf '%s\n' "unary" ;;
    tokuly.video.v1.WatchPartyService/UpdateParty) printf '%s\n' "unary" ;;
    tokuly.video.v1.WatchPartyService/SendPartyMessage) printf '%s\n' "unary" ;;
    tokuly.video.v1.WatchPartyService/InviteToParty) printf '%s\n' "unary" ;;
    tokuly.video.v1.WatchPartyService/EndParty) printf '%s\n' "unary" ;;
    tokuly.wallet.v1.EarningsService/GetEarningsSummary) printf '%s\n' "unary" ;;
    tokuly.wallet.v1.EarningsService/RequestPayout) printf '%s\n' "unary" ;;
    tokuly.wallet.v1.EarningsService/CancelPayoutRequest) printf '%s\n' "unary" ;;
    tokuly.wallet.v1.EarningsService/ListPayoutRequests) printf '%s\n' "unary" ;;
    tokuly.wallet.v1.WalletAdminService/ListPayoutQueue) printf '%s\n' "unary" ;;
    tokuly.wallet.v1.WalletAdminService/GetPayoutRequest) printf '%s\n' "unary" ;;
    tokuly.wallet.v1.WalletAdminService/ApprovePayout) printf '%s\n' "unary" ;;
    tokuly.wallet.v1.WalletAdminService/RejectPayout) printf '%s\n' "unary" ;;
    tokuly.wallet.v1.WalletAdminService/MarkPayoutPaid) printf '%s\n' "unary" ;;
    tokuly.wallet.v1.WalletAdminService/GetUserWallet) printf '%s\n' "unary" ;;
    tokuly.wallet.v1.WalletAdminService/ListUserLedgerEntries) printf '%s\n' "unary" ;;
    tokuly.wallet.v1.WalletAdminService/AdjustBalance) printf '%s\n' "unary" ;;
    tokuly.wallet.v1.WalletAdminService/ListAdjustments) printf '%s\n' "unary" ;;
    tokuly.wallet.v1.WalletAdminService/ListAllCoinPackages) printf '%s\n' "unary" ;;
    tokuly.wallet.v1.WalletAdminService/SaveCoinPackage) printf '%s\n' "unary" ;;
    tokuly.wallet.v1.WalletService/GetBalance) printf '%s\n' "unary" ;;
    tokuly.wallet.v1.WalletService/ListLedgerEntries) printf '%s\n' "unary" ;;
    tokuly.wallet.v1.WalletService/ListCoinPackages) printf '%s\n' "unary" ;;
    tokuly.wallet.v1.WalletService/StartPurchase) printf '%s\n' "unary" ;;
    tokuly.wallet.v1.WalletService/ConfirmPurchase) printf '%s\n' "unary" ;;
    tokuly.wallet.v1.WalletService/CancelPurchase) printf '%s\n' "unary" ;;
    tokuly.wallet.v1.WalletService/GetPurchase) printf '%s\n' "unary" ;;
    tokuly.wallet.v1.WalletService/ListPurchases) printf '%s\n' "unary" ;;
    tokuly.wallet.v1.WalletService/GetDailyBonus) printf '%s\n' "unary" ;;
    tokuly.wallet.v1.WalletService/ClaimDailyBonus) printf '%s\n' "unary" ;;
    tokuly.wallet.v1.WalletService/GetSpendingLimit) printf '%s\n' "unary" ;;
    tokuly.wallet.v1.WalletService/SetSpendingLimit) printf '%s\n' "unary" ;;
    *) return 1 ;;
  esac
}

tokuly__rpc_request_type() {
  case "$1/$2" in
    tokuly.admin.v1.AnnouncementService/ListAnnouncements) printf '%s\n' "tokuly.admin.v1.ListAnnouncementsRequest" ;;
    tokuly.admin.v1.AnnouncementService/GetAnnouncement) printf '%s\n' "tokuly.admin.v1.GetAnnouncementRequest" ;;
    tokuly.admin.v1.AnnouncementService/ListManagedAnnouncements) printf '%s\n' "tokuly.admin.v1.ListManagedAnnouncementsRequest" ;;
    tokuly.admin.v1.AnnouncementService/GetManagedAnnouncement) printf '%s\n' "tokuly.admin.v1.GetManagedAnnouncementRequest" ;;
    tokuly.admin.v1.AnnouncementService/CreateAnnouncement) printf '%s\n' "tokuly.admin.v1.CreateAnnouncementRequest" ;;
    tokuly.admin.v1.AnnouncementService/UpdateAnnouncement) printf '%s\n' "tokuly.admin.v1.UpdateAnnouncementRequest" ;;
    tokuly.admin.v1.AnnouncementService/PublishAnnouncement) printf '%s\n' "tokuly.admin.v1.PublishAnnouncementRequest" ;;
    tokuly.admin.v1.AnnouncementService/UnpublishAnnouncement) printf '%s\n' "tokuly.admin.v1.UnpublishAnnouncementRequest" ;;
    tokuly.admin.v1.AnnouncementService/DeleteAnnouncement) printf '%s\n' "tokuly.admin.v1.DeleteAnnouncementRequest" ;;
    tokuly.admin.v1.FeatureFlagService/ListFlags) printf '%s\n' "tokuly.admin.v1.ListFlagsRequest" ;;
    tokuly.admin.v1.FeatureFlagService/CreateFlag) printf '%s\n' "tokuly.admin.v1.CreateFlagRequest" ;;
    tokuly.admin.v1.FeatureFlagService/UpdateFlag) printf '%s\n' "tokuly.admin.v1.UpdateFlagRequest" ;;
    tokuly.admin.v1.FeatureFlagService/DeleteFlag) printf '%s\n' "tokuly.admin.v1.DeleteFlagRequest" ;;
    tokuly.admin.v1.FeatureFlagService/EvaluateFlags) printf '%s\n' "tokuly.admin.v1.EvaluateFlagsRequest" ;;
    tokuly.admin.v1.ModerationService/ListCases) printf '%s\n' "tokuly.admin.v1.ListCasesRequest" ;;
    tokuly.admin.v1.ModerationService/GetCase) printf '%s\n' "tokuly.admin.v1.GetCaseRequest" ;;
    tokuly.admin.v1.ModerationService/GetReportedProfile) printf '%s\n' "tokuly.admin.v1.GetReportedProfileRequest" ;;
    tokuly.admin.v1.ModerationService/ListCaseReports) printf '%s\n' "tokuly.admin.v1.ListCaseReportsRequest" ;;
    tokuly.admin.v1.ModerationService/AssignCase) printf '%s\n' "tokuly.admin.v1.AssignCaseRequest" ;;
    tokuly.admin.v1.ModerationService/AddCaseNote) printf '%s\n' "tokuly.admin.v1.AddCaseNoteRequest" ;;
    tokuly.admin.v1.ModerationService/ResolveCase) printf '%s\n' "tokuly.admin.v1.ResolveCaseRequest" ;;
    tokuly.admin.v1.ModerationService/ReopenCase) printf '%s\n' "tokuly.admin.v1.ReopenCaseRequest" ;;
    tokuly.admin.v1.ModerationService/TakedownContent) printf '%s\n' "tokuly.admin.v1.TakedownContentRequest" ;;
    tokuly.admin.v1.ModerationService/ListModerationActions) printf '%s\n' "tokuly.admin.v1.ListModerationActionsRequest" ;;
    tokuly.admin.v1.ServerSettingsService/ListServerSettings) printf '%s\n' "tokuly.admin.v1.ListServerSettingsRequest" ;;
    tokuly.admin.v1.ServerSettingsService/UpdateServerSetting) printf '%s\n' "tokuly.admin.v1.UpdateServerSettingRequest" ;;
    tokuly.admin.v1.ServerSettingsService/ExportServerSettings) printf '%s\n' "tokuly.admin.v1.ExportServerSettingsRequest" ;;
    tokuly.admin.v1.ServerSettingsService/ListServerSettingChanges) printf '%s\n' "tokuly.admin.v1.ListServerSettingChangesRequest" ;;
    tokuly.admin.v1.SystemService/GetServerStats) printf '%s\n' "tokuly.admin.v1.GetServerStatsRequest" ;;
    tokuly.admin.v1.SystemService/ListAuditLog) printf '%s\n' "tokuly.admin.v1.ListAuditLogRequest" ;;
    tokuly.admin.v1.SystemService/ListDeadLetters) printf '%s\n' "tokuly.admin.v1.ListDeadLettersRequest" ;;
    tokuly.admin.v1.SystemService/RedriveDeadLetters) printf '%s\n' "tokuly.admin.v1.RedriveDeadLettersRequest" ;;
    tokuly.admin.v1.UserAdminService/SearchUsers) printf '%s\n' "tokuly.admin.v1.SearchUsersRequest" ;;
    tokuly.admin.v1.UserAdminService/GetUser) printf '%s\n' "tokuly.admin.v1.GetUserRequest" ;;
    tokuly.admin.v1.UserAdminService/WarnUser) printf '%s\n' "tokuly.admin.v1.WarnUserRequest" ;;
    tokuly.admin.v1.UserAdminService/SuspendUser) printf '%s\n' "tokuly.admin.v1.SuspendUserRequest" ;;
    tokuly.admin.v1.UserAdminService/UnsuspendUser) printf '%s\n' "tokuly.admin.v1.UnsuspendUserRequest" ;;
    tokuly.admin.v1.UserAdminService/SetUserVerified) printf '%s\n' "tokuly.admin.v1.SetUserVerifiedRequest" ;;
    tokuly.admin.v1.UserAdminService/SetUserRoles) printf '%s\n' "tokuly.admin.v1.SetUserRolesRequest" ;;
    tokuly.admin.v1.UserAdminService/RevokeUserSessions) printf '%s\n' "tokuly.admin.v1.RevokeUserSessionsRequest" ;;
    tokuly.ask.v1.AskModerationService/InspectQuestion) printf '%s\n' "tokuly.ask.v1.InspectQuestionRequest" ;;
    tokuly.ask.v1.AskModerationService/InspectPromptResponse) printf '%s\n' "tokuly.ask.v1.InspectPromptResponseRequest" ;;
    tokuly.ask.v1.AskModerationService/InspectFlame) printf '%s\n' "tokuly.ask.v1.InspectFlameRequest" ;;
    tokuly.ask.v1.AskModerationService/ListPollQuestions) printf '%s\n' "tokuly.ask.v1.ListPollQuestionsRequest" ;;
    tokuly.ask.v1.AskModerationService/AddPollQuestion) printf '%s\n' "tokuly.ask.v1.AddPollQuestionRequest" ;;
    tokuly.ask.v1.AskModerationService/SetPollQuestionEnabled) printf '%s\n' "tokuly.ask.v1.SetPollQuestionEnabledRequest" ;;
    tokuly.ask.v1.ComplimentService/GetRound) printf '%s\n' "tokuly.ask.v1.GetRoundRequest" ;;
    tokuly.ask.v1.ComplimentService/Vote) printf '%s\n' "tokuly.ask.v1.VoteRequest" ;;
    tokuly.ask.v1.ComplimentService/SkipPoll) printf '%s\n' "tokuly.ask.v1.SkipPollRequest" ;;
    tokuly.ask.v1.ComplimentService/ShufflePoll) printf '%s\n' "tokuly.ask.v1.ShufflePollRequest" ;;
    tokuly.ask.v1.ComplimentService/ListFlames) printf '%s\n' "tokuly.ask.v1.ListFlamesRequest" ;;
    tokuly.ask.v1.ComplimentService/GetFlameSummary) printf '%s\n' "tokuly.ask.v1.GetFlameSummaryRequest" ;;
    tokuly.ask.v1.ComplimentService/MarkFlamesSeen) printf '%s\n' "tokuly.ask.v1.MarkFlamesSeenRequest" ;;
    tokuly.ask.v1.ComplimentService/BuyHint) printf '%s\n' "tokuly.ask.v1.BuyHintRequest" ;;
    tokuly.ask.v1.ComplimentService/GetTopFlames) printf '%s\n' "tokuly.ask.v1.GetTopFlamesRequest" ;;
    tokuly.ask.v1.PromptService/CreatePrompt) printf '%s\n' "tokuly.ask.v1.CreatePromptRequest" ;;
    tokuly.ask.v1.PromptService/ClosePrompt) printf '%s\n' "tokuly.ask.v1.ClosePromptRequest" ;;
    tokuly.ask.v1.PromptService/DeletePrompt) printf '%s\n' "tokuly.ask.v1.DeletePromptRequest" ;;
    tokuly.ask.v1.PromptService/GetPrompt) printf '%s\n' "tokuly.ask.v1.GetPromptRequest" ;;
    tokuly.ask.v1.PromptService/ListPrompts) printf '%s\n' "tokuly.ask.v1.ListPromptsRequest" ;;
    tokuly.ask.v1.PromptService/ListFriendPrompts) printf '%s\n' "tokuly.ask.v1.ListFriendPromptsRequest" ;;
    tokuly.ask.v1.PromptService/RespondToPrompt) printf '%s\n' "tokuly.ask.v1.RespondToPromptRequest" ;;
    tokuly.ask.v1.PromptService/ListPromptResponses) printf '%s\n' "tokuly.ask.v1.ListPromptResponsesRequest" ;;
    tokuly.ask.v1.PromptService/ListPublishedResponses) printf '%s\n' "tokuly.ask.v1.ListPublishedResponsesRequest" ;;
    tokuly.ask.v1.PromptService/SetResponsePublished) printf '%s\n' "tokuly.ask.v1.SetResponsePublishedRequest" ;;
    tokuly.ask.v1.PromptService/ReleaseResponse) printf '%s\n' "tokuly.ask.v1.ReleaseResponseRequest" ;;
    tokuly.ask.v1.PromptService/DeleteResponse) printf '%s\n' "tokuly.ask.v1.DeleteResponseRequest" ;;
    tokuly.ask.v1.QuestionBoxService/GetSettings) printf '%s\n' "tokuly.ask.v1.GetSettingsRequest" ;;
    tokuly.ask.v1.QuestionBoxService/UpdateSettings) printf '%s\n' "tokuly.ask.v1.UpdateSettingsRequest" ;;
    tokuly.ask.v1.QuestionBoxService/GetBox) printf '%s\n' "tokuly.ask.v1.GetBoxRequest" ;;
    tokuly.ask.v1.QuestionBoxService/AskQuestion) printf '%s\n' "tokuly.ask.v1.AskQuestionRequest" ;;
    tokuly.ask.v1.QuestionBoxService/ListAskedQuestions) printf '%s\n' "tokuly.ask.v1.ListAskedQuestionsRequest" ;;
    tokuly.ask.v1.QuestionBoxService/WithdrawQuestion) printf '%s\n' "tokuly.ask.v1.WithdrawQuestionRequest" ;;
    tokuly.ask.v1.QuestionBoxService/ListInbox) printf '%s\n' "tokuly.ask.v1.ListInboxRequest" ;;
    tokuly.ask.v1.QuestionBoxService/GetInboxCounts) printf '%s\n' "tokuly.ask.v1.GetInboxCountsRequest" ;;
    tokuly.ask.v1.QuestionBoxService/MarkQuestionsRead) printf '%s\n' "tokuly.ask.v1.MarkQuestionsReadRequest" ;;
    tokuly.ask.v1.QuestionBoxService/MoveQuestion) printf '%s\n' "tokuly.ask.v1.MoveQuestionRequest" ;;
    tokuly.ask.v1.QuestionBoxService/DeleteQuestion) printf '%s\n' "tokuly.ask.v1.DeleteQuestionRequest" ;;
    tokuly.ask.v1.QuestionBoxService/AnswerQuestion) printf '%s\n' "tokuly.ask.v1.AnswerQuestionRequest" ;;
    tokuly.ask.v1.QuestionBoxService/UpdateAnswer) printf '%s\n' "tokuly.ask.v1.UpdateAnswerRequest" ;;
    tokuly.ask.v1.QuestionBoxService/DeleteAnswer) printf '%s\n' "tokuly.ask.v1.DeleteAnswerRequest" ;;
    tokuly.ask.v1.QuestionBoxService/ListAnswers) printf '%s\n' "tokuly.ask.v1.ListAnswersRequest" ;;
    tokuly.ask.v1.QuestionBoxService/GetQuestion) printf '%s\n' "tokuly.ask.v1.GetQuestionRequest" ;;
    tokuly.ask.v1.QuestionBoxService/BlockSender) printf '%s\n' "tokuly.ask.v1.BlockSenderRequest" ;;
    tokuly.ask.v1.QuestionBoxService/ListSenderBlocks) printf '%s\n' "tokuly.ask.v1.ListSenderBlocksRequest" ;;
    tokuly.ask.v1.QuestionBoxService/UnblockSender) printf '%s\n' "tokuly.ask.v1.UnblockSenderRequest" ;;
    tokuly.chat.v1.AssistAdminService/GetAssistInstance) printf '%s\n' "tokuly.chat.v1.GetAssistInstanceRequest" ;;
    tokuly.chat.v1.AssistAdminService/UpdateAssistProvider) printf '%s\n' "tokuly.chat.v1.UpdateAssistProviderRequest" ;;
    tokuly.chat.v1.AssistAdminService/SetDefaultAssistProvider) printf '%s\n' "tokuly.chat.v1.SetDefaultAssistProviderRequest" ;;
    tokuly.chat.v1.AssistService/RewriteDraft) printf '%s\n' "tokuly.chat.v1.RewriteDraftRequest" ;;
    tokuly.chat.v1.AssistService/SuggestReplies) printf '%s\n' "tokuly.chat.v1.SuggestRepliesRequest" ;;
    tokuly.chat.v1.AssistService/TranslateMessage) printf '%s\n' "tokuly.chat.v1.TranslateMessageRequest" ;;
    tokuly.chat.v1.AssistService/GetAssistSettings) printf '%s\n' "tokuly.chat.v1.GetAssistSettingsRequest" ;;
    tokuly.chat.v1.AssistService/ChooseAssistProvider) printf '%s\n' "tokuly.chat.v1.ChooseAssistProviderRequest" ;;
    tokuly.chat.v1.AssistService/SetOwnApiKey) printf '%s\n' "tokuly.chat.v1.SetOwnApiKeyRequest" ;;
    tokuly.chat.v1.AssistService/RemoveOwnApiKey) printf '%s\n' "tokuly.chat.v1.RemoveOwnApiKeyRequest" ;;
    tokuly.chat.v1.AssistService/SetAiMessageConsent) printf '%s\n' "tokuly.chat.v1.SetAiMessageConsentRequest" ;;
    tokuly.chat.v1.AssistService/OpenBotConversation) printf '%s\n' "tokuly.chat.v1.OpenBotConversationRequest" ;;
    tokuly.chat.v1.AssistService/SetBotEnabled) printf '%s\n' "tokuly.chat.v1.SetBotEnabledRequest" ;;
    tokuly.chat.v1.AssistService/SetBotToolAllowed) printf '%s\n' "tokuly.chat.v1.SetBotToolAllowedRequest" ;;
    tokuly.chat.v1.CallService/StartCall) printf '%s\n' "tokuly.chat.v1.StartCallRequest" ;;
    tokuly.chat.v1.CallService/JoinCall) printf '%s\n' "tokuly.chat.v1.JoinCallRequest" ;;
    tokuly.chat.v1.CallService/DeclineCall) printf '%s\n' "tokuly.chat.v1.DeclineCallRequest" ;;
    tokuly.chat.v1.CallService/LeaveCall) printf '%s\n' "tokuly.chat.v1.LeaveCallRequest" ;;
    tokuly.chat.v1.CallService/GetCall) printf '%s\n' "tokuly.chat.v1.GetCallRequest" ;;
    tokuly.chat.v1.CallService/ListCalls) printf '%s\n' "tokuly.chat.v1.ListCallsRequest" ;;
    tokuly.chat.v1.ConversationService/GetCapabilities) printf '%s\n' "tokuly.chat.v1.GetCapabilitiesRequest" ;;
    tokuly.chat.v1.ConversationService/OpenDirect) printf '%s\n' "tokuly.chat.v1.OpenDirectRequest" ;;
    tokuly.chat.v1.ConversationService/CreateGroup) printf '%s\n' "tokuly.chat.v1.CreateGroupRequest" ;;
    tokuly.chat.v1.ConversationService/GetConversation) printf '%s\n' "tokuly.chat.v1.GetConversationRequest" ;;
    tokuly.chat.v1.ConversationService/ListConversations) printf '%s\n' "tokuly.chat.v1.ListConversationsRequest" ;;
    tokuly.chat.v1.ConversationService/UpdateGroup) printf '%s\n' "tokuly.chat.v1.UpdateGroupRequest" ;;
    tokuly.chat.v1.ConversationService/ListMembers) printf '%s\n' "tokuly.chat.v1.ListMembersRequest" ;;
    tokuly.chat.v1.ConversationService/AddMembers) printf '%s\n' "tokuly.chat.v1.AddMembersRequest" ;;
    tokuly.chat.v1.ConversationService/RemoveMember) printf '%s\n' "tokuly.chat.v1.RemoveMemberRequest" ;;
    tokuly.chat.v1.ConversationService/SetMemberRole) printf '%s\n' "tokuly.chat.v1.SetMemberRoleRequest" ;;
    tokuly.chat.v1.ConversationService/LeaveConversation) printf '%s\n' "tokuly.chat.v1.LeaveConversationRequest" ;;
    tokuly.chat.v1.ConversationService/UpdatePreferences) printf '%s\n' "tokuly.chat.v1.UpdatePreferencesRequest" ;;
    tokuly.chat.v1.ConversationService/HideConversation) printf '%s\n' "tokuly.chat.v1.HideConversationRequest" ;;
    tokuly.chat.v1.ConversationService/RespondToRequest) printf '%s\n' "tokuly.chat.v1.RespondToRequestRequest" ;;
    tokuly.chat.v1.ConversationService/MarkRead) printf '%s\n' "tokuly.chat.v1.MarkReadRequest" ;;
    tokuly.chat.v1.ConversationService/GetUnreadCounts) printf '%s\n' "tokuly.chat.v1.GetUnreadCountsRequest" ;;
    tokuly.chat.v1.MessageService/SendMessage) printf '%s\n' "tokuly.chat.v1.SendMessageRequest" ;;
    tokuly.chat.v1.MessageService/SendHello) printf '%s\n' "tokuly.chat.v1.SendHelloRequest" ;;
    tokuly.chat.v1.MessageService/EditMessage) printf '%s\n' "tokuly.chat.v1.EditMessageRequest" ;;
    tokuly.chat.v1.MessageService/DeleteMessage) printf '%s\n' "tokuly.chat.v1.DeleteMessageRequest" ;;
    tokuly.chat.v1.MessageService/GetMessage) printf '%s\n' "tokuly.chat.v1.GetMessageRequest" ;;
    tokuly.chat.v1.MessageService/ListMessages) printf '%s\n' "tokuly.chat.v1.ListMessagesRequest" ;;
    tokuly.chat.v1.MessageService/SearchMessages) printf '%s\n' "tokuly.chat.v1.SearchMessagesRequest" ;;
    tokuly.chat.v1.MessageService/ForwardMessages) printf '%s\n' "tokuly.chat.v1.ForwardMessagesRequest" ;;
    tokuly.chat.v1.MessageService/AddReaction) printf '%s\n' "tokuly.chat.v1.AddReactionRequest" ;;
    tokuly.chat.v1.MessageService/RemoveReaction) printf '%s\n' "tokuly.chat.v1.RemoveReactionRequest" ;;
    tokuly.chat.v1.MessageService/ListReactions) printf '%s\n' "tokuly.chat.v1.ListReactionsRequest" ;;
    tokuly.chat.v1.MessageService/PinMessage) printf '%s\n' "tokuly.chat.v1.PinMessageRequest" ;;
    tokuly.chat.v1.MessageService/UnpinMessage) printf '%s\n' "tokuly.chat.v1.UnpinMessageRequest" ;;
    tokuly.chat.v1.MessageService/ListPinnedMessages) printf '%s\n' "tokuly.chat.v1.ListPinnedMessagesRequest" ;;
    tokuly.chat.v1.MessageService/ListReadReceipts) printf '%s\n' "tokuly.chat.v1.ListReadReceiptsRequest" ;;
    tokuly.chat.v1.MessageService/ListSharedMedia) printf '%s\n' "tokuly.chat.v1.ListSharedMediaRequest" ;;
    tokuly.chat.v1.PovService/RequestPov) printf '%s\n' "tokuly.chat.v1.RequestPovRequest" ;;
    tokuly.chat.v1.PovService/AnswerPov) printf '%s\n' "tokuly.chat.v1.AnswerPovRequest" ;;
    tokuly.chat.v1.PovService/DeclinePov) printf '%s\n' "tokuly.chat.v1.DeclinePovRequest" ;;
    tokuly.chat.v1.PovService/CancelPov) printf '%s\n' "tokuly.chat.v1.CancelPovRequest" ;;
    tokuly.chat.v1.PovService/SavePov) printf '%s\n' "tokuly.chat.v1.SavePovRequest" ;;
    tokuly.community.v1.CommunityBoardService/CreateChannel) printf '%s\n' "tokuly.community.v1.CreateChannelRequest" ;;
    tokuly.community.v1.CommunityBoardService/UpdateChannel) printf '%s\n' "tokuly.community.v1.UpdateChannelRequest" ;;
    tokuly.community.v1.CommunityBoardService/DeleteChannel) printf '%s\n' "tokuly.community.v1.DeleteChannelRequest" ;;
    tokuly.community.v1.CommunityBoardService/ReorderChannels) printf '%s\n' "tokuly.community.v1.ReorderChannelsRequest" ;;
    tokuly.community.v1.CommunityBoardService/ListChannels) printf '%s\n' "tokuly.community.v1.ListChannelsRequest" ;;
    tokuly.community.v1.CommunityBoardService/CreateThread) printf '%s\n' "tokuly.community.v1.CreateThreadRequest" ;;
    tokuly.community.v1.CommunityBoardService/GetThread) printf '%s\n' "tokuly.community.v1.GetThreadRequest" ;;
    tokuly.community.v1.CommunityBoardService/UpdateThread) printf '%s\n' "tokuly.community.v1.UpdateThreadRequest" ;;
    tokuly.community.v1.CommunityBoardService/DeleteThread) printf '%s\n' "tokuly.community.v1.DeleteThreadRequest" ;;
    tokuly.community.v1.CommunityBoardService/ListThreads) printf '%s\n' "tokuly.community.v1.ListThreadsRequest" ;;
    tokuly.community.v1.CommunityBoardService/ListAnnouncements) printf '%s\n' "tokuly.community.v1.ListAnnouncementsRequest" ;;
    tokuly.community.v1.CommunityBoardService/ListFollowedThreads) printf '%s\n' "tokuly.community.v1.ListFollowedThreadsRequest" ;;
    tokuly.community.v1.CommunityBoardService/PinThread) printf '%s\n' "tokuly.community.v1.PinThreadRequest" ;;
    tokuly.community.v1.CommunityBoardService/LockThread) printf '%s\n' "tokuly.community.v1.LockThreadRequest" ;;
    tokuly.community.v1.CommunityBoardService/SetAnnouncement) printf '%s\n' "tokuly.community.v1.SetAnnouncementRequest" ;;
    tokuly.community.v1.CommunityBoardService/SetThreadFollow) printf '%s\n' "tokuly.community.v1.SetThreadFollowRequest" ;;
    tokuly.community.v1.CommunityBoardService/MarkRead) printf '%s\n' "tokuly.community.v1.MarkReadRequest" ;;
    tokuly.community.v1.CommunityBoardService/VotePoll) printf '%s\n' "tokuly.community.v1.VotePollRequest" ;;
    tokuly.community.v1.CommunityBoardService/ClosePoll) printf '%s\n' "tokuly.community.v1.ClosePollRequest" ;;
    tokuly.community.v1.CommunityBoardService/CreateReply) printf '%s\n' "tokuly.community.v1.CreateReplyRequest" ;;
    tokuly.community.v1.CommunityBoardService/GetReply) printf '%s\n' "tokuly.community.v1.GetReplyRequest" ;;
    tokuly.community.v1.CommunityBoardService/UpdateReply) printf '%s\n' "tokuly.community.v1.UpdateReplyRequest" ;;
    tokuly.community.v1.CommunityBoardService/DeleteReply) printf '%s\n' "tokuly.community.v1.DeleteReplyRequest" ;;
    tokuly.community.v1.CommunityBoardService/ListReplies) printf '%s\n' "tokuly.community.v1.ListRepliesRequest" ;;
    tokuly.community.v1.CommunityDiscoveryService/ListDirectory) printf '%s\n' "tokuly.community.v1.ListDirectoryRequest" ;;
    tokuly.community.v1.CommunityDiscoveryService/ListTrending) printf '%s\n' "tokuly.community.v1.ListTrendingRequest" ;;
    tokuly.community.v1.CommunityDiscoveryService/ListFriendsCommunities) printf '%s\n' "tokuly.community.v1.ListFriendsCommunitiesRequest" ;;
    tokuly.community.v1.CommunityDiscoveryService/ListSchoolCommunities) printf '%s\n' "tokuly.community.v1.ListSchoolCommunitiesRequest" ;;
    tokuly.community.v1.CommunityDiscoveryService/ListPopularTags) printf '%s\n' "tokuly.community.v1.ListPopularTagsRequest" ;;
    tokuly.community.v1.CommunityEventService/CreateEvent) printf '%s\n' "tokuly.community.v1.CreateEventRequest" ;;
    tokuly.community.v1.CommunityEventService/UpdateEvent) printf '%s\n' "tokuly.community.v1.UpdateEventRequest" ;;
    tokuly.community.v1.CommunityEventService/CancelEvent) printf '%s\n' "tokuly.community.v1.CancelEventRequest" ;;
    tokuly.community.v1.CommunityEventService/DeleteEvent) printf '%s\n' "tokuly.community.v1.DeleteEventRequest" ;;
    tokuly.community.v1.CommunityEventService/GetEvent) printf '%s\n' "tokuly.community.v1.GetEventRequest" ;;
    tokuly.community.v1.CommunityEventService/ListEvents) printf '%s\n' "tokuly.community.v1.ListEventsRequest" ;;
    tokuly.community.v1.CommunityEventService/ListMyEvents) printf '%s\n' "tokuly.community.v1.ListMyEventsRequest" ;;
    tokuly.community.v1.CommunityEventService/Rsvp) printf '%s\n' "tokuly.community.v1.RsvpRequest" ;;
    tokuly.community.v1.CommunityEventService/ListAttendees) printf '%s\n' "tokuly.community.v1.ListAttendeesRequest" ;;
    tokuly.community.v1.CommunityEventService/GetCheckInCode) printf '%s\n' "tokuly.community.v1.GetCheckInCodeRequest" ;;
    tokuly.community.v1.CommunityEventService/CheckIn) printf '%s\n' "tokuly.community.v1.CheckInRequest" ;;
    tokuly.community.v1.CommunityEventService/CheckInAttendee) printf '%s\n' "tokuly.community.v1.CheckInAttendeeRequest" ;;
    tokuly.community.v1.CommunityModerationService/RemoveMember) printf '%s\n' "tokuly.community.v1.RemoveMemberRequest" ;;
    tokuly.community.v1.CommunityModerationService/BanMember) printf '%s\n' "tokuly.community.v1.BanMemberRequest" ;;
    tokuly.community.v1.CommunityModerationService/UnbanMember) printf '%s\n' "tokuly.community.v1.UnbanMemberRequest" ;;
    tokuly.community.v1.CommunityModerationService/ListBans) printf '%s\n' "tokuly.community.v1.ListBansRequest" ;;
    tokuly.community.v1.CommunityModerationService/TimeoutMember) printf '%s\n' "tokuly.community.v1.TimeoutMemberRequest" ;;
    tokuly.community.v1.CommunityModerationService/ClearTimeout) printf '%s\n' "tokuly.community.v1.ClearTimeoutRequest" ;;
    tokuly.community.v1.CommunityModerationService/GetSafetySettings) printf '%s\n' "tokuly.community.v1.GetSafetySettingsRequest" ;;
    tokuly.community.v1.CommunityModerationService/UpdateSafetySettings) printf '%s\n' "tokuly.community.v1.UpdateSafetySettingsRequest" ;;
    tokuly.community.v1.CommunityModerationService/SetSlowMode) printf '%s\n' "tokuly.community.v1.SetSlowModeRequest" ;;
    tokuly.community.v1.CommunityModerationService/ListReviewQueue) printf '%s\n' "tokuly.community.v1.ListReviewQueueRequest" ;;
    tokuly.community.v1.CommunityModerationService/ReviewPost) printf '%s\n' "tokuly.community.v1.ReviewPostRequest" ;;
    tokuly.community.v1.CommunityModerationService/RevealAuthor) printf '%s\n' "tokuly.community.v1.RevealAuthorRequest" ;;
    tokuly.community.v1.CommunityModerationService/GetContentHistory) printf '%s\n' "tokuly.community.v1.GetContentHistoryRequest" ;;
    tokuly.community.v1.CommunityModerationService/ListModerationLog) printf '%s\n' "tokuly.community.v1.ListModerationLogRequest" ;;
    tokuly.community.v1.CommunityService/CreateCommunity) printf '%s\n' "tokuly.community.v1.CreateCommunityRequest" ;;
    tokuly.community.v1.CommunityService/GetCommunity) printf '%s\n' "tokuly.community.v1.GetCommunityRequest" ;;
    tokuly.community.v1.CommunityService/UpdateCommunity) printf '%s\n' "tokuly.community.v1.UpdateCommunityRequest" ;;
    tokuly.community.v1.CommunityService/DeleteCommunity) printf '%s\n' "tokuly.community.v1.DeleteCommunityRequest" ;;
    tokuly.community.v1.CommunityService/CheckHandle) printf '%s\n' "tokuly.community.v1.CheckHandleRequest" ;;
    tokuly.community.v1.CommunityService/TransferOwnership) printf '%s\n' "tokuly.community.v1.TransferOwnershipRequest" ;;
    tokuly.community.v1.CommunityService/ListMyCommunities) printf '%s\n' "tokuly.community.v1.ListMyCommunitiesRequest" ;;
    tokuly.community.v1.CommunityService/ListUserCommunities) printf '%s\n' "tokuly.community.v1.ListUserCommunitiesRequest" ;;
    tokuly.community.v1.CommunityService/JoinCommunity) printf '%s\n' "tokuly.community.v1.JoinCommunityRequest" ;;
    tokuly.community.v1.CommunityService/PreviewInvite) printf '%s\n' "tokuly.community.v1.PreviewInviteRequest" ;;
    tokuly.community.v1.CommunityService/LeaveCommunity) printf '%s\n' "tokuly.community.v1.LeaveCommunityRequest" ;;
    tokuly.community.v1.CommunityService/CancelJoinRequest) printf '%s\n' "tokuly.community.v1.CancelJoinRequestRequest" ;;
    tokuly.community.v1.CommunityService/ListJoinRequests) printf '%s\n' "tokuly.community.v1.ListJoinRequestsRequest" ;;
    tokuly.community.v1.CommunityService/RespondJoinRequest) printf '%s\n' "tokuly.community.v1.RespondJoinRequestRequest" ;;
    tokuly.community.v1.CommunityService/ListMembers) printf '%s\n' "tokuly.community.v1.ListMembersRequest" ;;
    tokuly.community.v1.CommunityService/GetMember) printf '%s\n' "tokuly.community.v1.GetMemberRequest" ;;
    tokuly.community.v1.CommunityService/SetMemberRole) printf '%s\n' "tokuly.community.v1.SetMemberRoleRequest" ;;
    tokuly.community.v1.CommunityService/UpdateMembership) printf '%s\n' "tokuly.community.v1.UpdateMembershipRequest" ;;
    tokuly.community.v1.CommunityService/CreateInvite) printf '%s\n' "tokuly.community.v1.CreateInviteRequest" ;;
    tokuly.community.v1.CommunityService/ListInvites) printf '%s\n' "tokuly.community.v1.ListInvitesRequest" ;;
    tokuly.community.v1.CommunityService/RevokeInvite) printf '%s\n' "tokuly.community.v1.RevokeInviteRequest" ;;
    tokuly.dev.v1.AppService/CreateApp) printf '%s\n' "tokuly.dev.v1.CreateAppRequest" ;;
    tokuly.dev.v1.AppService/UpdateApp) printf '%s\n' "tokuly.dev.v1.UpdateAppRequest" ;;
    tokuly.dev.v1.AppService/GetApp) printf '%s\n' "tokuly.dev.v1.GetAppRequest" ;;
    tokuly.dev.v1.AppService/ListApps) printf '%s\n' "tokuly.dev.v1.ListAppsRequest" ;;
    tokuly.dev.v1.AppService/DeleteApp) printf '%s\n' "tokuly.dev.v1.DeleteAppRequest" ;;
    tokuly.dev.v1.AppService/RotateClientSecret) printf '%s\n' "tokuly.dev.v1.RotateClientSecretRequest" ;;
    tokuly.dev.v1.AppService/ListAppUsers) printf '%s\n' "tokuly.dev.v1.ListAppUsersRequest" ;;
    tokuly.dev.v1.AuthorizationService/GetPublicApp) printf '%s\n' "tokuly.dev.v1.GetPublicAppRequest" ;;
    tokuly.dev.v1.AuthorizationService/GetConsent) printf '%s\n' "tokuly.dev.v1.GetConsentRequest" ;;
    tokuly.dev.v1.AuthorizationService/ApproveAuthorization) printf '%s\n' "tokuly.dev.v1.ApproveAuthorizationRequest" ;;
    tokuly.dev.v1.AuthorizationService/DenyAuthorization) printf '%s\n' "tokuly.dev.v1.DenyAuthorizationRequest" ;;
    tokuly.dev.v1.AuthorizationService/GetDeviceConsent) printf '%s\n' "tokuly.dev.v1.GetDeviceConsentRequest" ;;
    tokuly.dev.v1.AuthorizationService/ApproveDevice) printf '%s\n' "tokuly.dev.v1.ApproveDeviceRequest" ;;
    tokuly.dev.v1.AuthorizationService/DenyDevice) printf '%s\n' "tokuly.dev.v1.DenyDeviceRequest" ;;
    tokuly.dev.v1.AuthorizationService/ListAuthorizedApps) printf '%s\n' "tokuly.dev.v1.ListAuthorizedAppsRequest" ;;
    tokuly.dev.v1.AuthorizationService/RevokeAuthorizedApp) printf '%s\n' "tokuly.dev.v1.RevokeAuthorizedAppRequest" ;;
    tokuly.dev.v1.BotService/CreateBot) printf '%s\n' "tokuly.dev.v1.CreateBotRequest" ;;
    tokuly.dev.v1.BotService/GetBot) printf '%s\n' "tokuly.dev.v1.GetBotRequest" ;;
    tokuly.dev.v1.BotService/ListBots) printf '%s\n' "tokuly.dev.v1.ListBotsRequest" ;;
    tokuly.dev.v1.BotService/UpdateBot) printf '%s\n' "tokuly.dev.v1.UpdateBotRequest" ;;
    tokuly.dev.v1.BotService/SetBotDisabled) printf '%s\n' "tokuly.dev.v1.SetBotDisabledRequest" ;;
    tokuly.dev.v1.BotService/DeleteBot) printf '%s\n' "tokuly.dev.v1.DeleteBotRequest" ;;
    tokuly.dev.v1.BotService/CreateBotToken) printf '%s\n' "tokuly.dev.v1.CreateBotTokenRequest" ;;
    tokuly.dev.v1.BotService/ListBotTokens) printf '%s\n' "tokuly.dev.v1.ListBotTokensRequest" ;;
    tokuly.dev.v1.BotService/RevokeBotToken) printf '%s\n' "tokuly.dev.v1.RevokeBotTokenRequest" ;;
    tokuly.dev.v1.BotService/OfferBotTransfer) printf '%s\n' "tokuly.dev.v1.OfferBotTransferRequest" ;;
    tokuly.dev.v1.BotService/ListBotTransfers) printf '%s\n' "tokuly.dev.v1.ListBotTransfersRequest" ;;
    tokuly.dev.v1.BotService/AcceptBotTransfer) printf '%s\n' "tokuly.dev.v1.AcceptBotTransferRequest" ;;
    tokuly.dev.v1.BotService/CancelBotTransfer) printf '%s\n' "tokuly.dev.v1.CancelBotTransferRequest" ;;
    tokuly.dev.v1.MiniAppReviewService/ListMiniAppReviews) printf '%s\n' "tokuly.dev.v1.ListMiniAppReviewsRequest" ;;
    tokuly.dev.v1.MiniAppReviewService/ReviewMiniApp) printf '%s\n' "tokuly.dev.v1.ReviewMiniAppRequest" ;;
    tokuly.dev.v1.MiniAppService/ListMiniAppScopes) printf '%s\n' "tokuly.dev.v1.ListMiniAppScopesRequest" ;;
    tokuly.dev.v1.MiniAppService/GetMiniAppReview) printf '%s\n' "tokuly.dev.v1.GetMiniAppReviewRequest" ;;
    tokuly.dev.v1.MiniAppService/SetMiniAppManifest) printf '%s\n' "tokuly.dev.v1.SetMiniAppManifestRequest" ;;
    tokuly.dev.v1.MiniAppService/SubmitMiniApp) printf '%s\n' "tokuly.dev.v1.SubmitMiniAppRequest" ;;
    tokuly.dev.v1.MiniAppService/DeleteMiniApp) printf '%s\n' "tokuly.dev.v1.DeleteMiniAppRequest" ;;
    tokuly.dev.v1.MiniAppService/GetMiniApp) printf '%s\n' "tokuly.dev.v1.GetMiniAppRequest" ;;
    tokuly.dev.v1.MiniAppService/ListMiniApps) printf '%s\n' "tokuly.dev.v1.ListMiniAppsRequest" ;;
    tokuly.dev.v1.MiniAppService/GrantMiniApp) printf '%s\n' "tokuly.dev.v1.GrantMiniAppRequest" ;;
    tokuly.dev.v1.MiniAppService/RevokeMiniAppGrant) printf '%s\n' "tokuly.dev.v1.RevokeMiniAppGrantRequest" ;;
    tokuly.dev.v1.MiniAppService/GetMiniAppPeople) printf '%s\n' "tokuly.dev.v1.GetMiniAppPeopleRequest" ;;
    tokuly.dev.v1.MiniAppService/CheckMiniAppFriends) printf '%s\n' "tokuly.dev.v1.CheckMiniAppFriendsRequest" ;;
    tokuly.dev.v1.MiniAppService/StartMiniAppSignIn) printf '%s\n' "tokuly.dev.v1.StartMiniAppSignInRequest" ;;
    tokuly.dev.v1.ReferenceService/ListServices) printf '%s\n' "tokuly.dev.v1.ListServicesRequest" ;;
    tokuly.dev.v1.ReferenceService/GetMethod) printf '%s\n' "tokuly.dev.v1.GetMethodRequest" ;;
    tokuly.dev.v1.TokenService/ListScopes) printf '%s\n' "tokuly.dev.v1.ListScopesRequest" ;;
    tokuly.dev.v1.TokenService/CreateToken) printf '%s\n' "tokuly.dev.v1.CreateTokenRequest" ;;
    tokuly.dev.v1.TokenService/ListTokens) printf '%s\n' "tokuly.dev.v1.ListTokensRequest" ;;
    tokuly.dev.v1.TokenService/RevokeToken) printf '%s\n' "tokuly.dev.v1.RevokeTokenRequest" ;;
    tokuly.dev.v1.TokenService/GetCurrentToken) printf '%s\n' "tokuly.dev.v1.GetCurrentTokenRequest" ;;
    tokuly.dev.v1.UsageService/GetUsage) printf '%s\n' "tokuly.dev.v1.GetUsageRequest" ;;
    tokuly.dev.v1.WebhookService/ListEventTypes) printf '%s\n' "tokuly.dev.v1.ListEventTypesRequest" ;;
    tokuly.dev.v1.WebhookService/CreateWebhook) printf '%s\n' "tokuly.dev.v1.CreateWebhookRequest" ;;
    tokuly.dev.v1.WebhookService/UpdateWebhook) printf '%s\n' "tokuly.dev.v1.UpdateWebhookRequest" ;;
    tokuly.dev.v1.WebhookService/GetWebhook) printf '%s\n' "tokuly.dev.v1.GetWebhookRequest" ;;
    tokuly.dev.v1.WebhookService/ListWebhooks) printf '%s\n' "tokuly.dev.v1.ListWebhooksRequest" ;;
    tokuly.dev.v1.WebhookService/DeleteWebhook) printf '%s\n' "tokuly.dev.v1.DeleteWebhookRequest" ;;
    tokuly.dev.v1.WebhookService/RotateWebhookSecret) printf '%s\n' "tokuly.dev.v1.RotateWebhookSecretRequest" ;;
    tokuly.dev.v1.WebhookService/PingWebhook) printf '%s\n' "tokuly.dev.v1.PingWebhookRequest" ;;
    tokuly.dev.v1.WebhookService/ListDeliveries) printf '%s\n' "tokuly.dev.v1.ListDeliveriesRequest" ;;
    tokuly.dev.v1.WebhookService/GetDelivery) printf '%s\n' "tokuly.dev.v1.GetDeliveryRequest" ;;
    tokuly.dev.v1.WebhookService/ReplayDelivery) printf '%s\n' "tokuly.dev.v1.ReplayDeliveryRequest" ;;
    tokuly.emoji.v1.EmojiAdminService/ListReviewQueue) printf '%s\n' "tokuly.emoji.v1.ListReviewQueueRequest" ;;
    tokuly.emoji.v1.EmojiAdminService/ApproveEmoji) printf '%s\n' "tokuly.emoji.v1.ApproveEmojiRequest" ;;
    tokuly.emoji.v1.EmojiAdminService/RejectEmoji) printf '%s\n' "tokuly.emoji.v1.RejectEmojiRequest" ;;
    tokuly.emoji.v1.EmojiAdminService/ListEmoji) printf '%s\n' "tokuly.emoji.v1.ListEmojiRequest" ;;
    tokuly.emoji.v1.EmojiAdminService/AddEmoji) printf '%s\n' "tokuly.emoji.v1.AddEmojiRequest" ;;
    tokuly.emoji.v1.EmojiAdminService/UpdateEmoji) printf '%s\n' "tokuly.emoji.v1.UpdateEmojiRequest" ;;
    tokuly.emoji.v1.EmojiAdminService/DisableEmoji) printf '%s\n' "tokuly.emoji.v1.DisableEmojiRequest" ;;
    tokuly.emoji.v1.EmojiAdminService/EnableEmoji) printf '%s\n' "tokuly.emoji.v1.EnableEmojiRequest" ;;
    tokuly.emoji.v1.EmojiAdminService/DeleteEmoji) printf '%s\n' "tokuly.emoji.v1.DeleteEmojiRequest" ;;
    tokuly.emoji.v1.EmojiAdminService/BulkUpdateEmoji) printf '%s\n' "tokuly.emoji.v1.BulkUpdateEmojiRequest" ;;
    tokuly.emoji.v1.EmojiAdminService/BulkDeleteEmoji) printf '%s\n' "tokuly.emoji.v1.BulkDeleteEmojiRequest" ;;
    tokuly.emoji.v1.EmojiAdminService/SetSubmitterTrusted) printf '%s\n' "tokuly.emoji.v1.SetSubmitterTrustedRequest" ;;
    tokuly.emoji.v1.EmojiAdminService/ListTrustedSubmitters) printf '%s\n' "tokuly.emoji.v1.ListTrustedSubmittersRequest" ;;
    tokuly.emoji.v1.EmojiAdminService/CreateCategory) printf '%s\n' "tokuly.emoji.v1.CreateCategoryRequest" ;;
    tokuly.emoji.v1.EmojiAdminService/RenameCategory) printf '%s\n' "tokuly.emoji.v1.RenameCategoryRequest" ;;
    tokuly.emoji.v1.EmojiAdminService/ReorderCategories) printf '%s\n' "tokuly.emoji.v1.ReorderCategoriesRequest" ;;
    tokuly.emoji.v1.EmojiAdminService/DeleteCategory) printf '%s\n' "tokuly.emoji.v1.DeleteCategoryRequest" ;;
    tokuly.emoji.v1.EmojiAdminService/StartImport) printf '%s\n' "tokuly.emoji.v1.StartImportRequest" ;;
    tokuly.emoji.v1.EmojiAdminService/GetImport) printf '%s\n' "tokuly.emoji.v1.GetImportRequest" ;;
    tokuly.emoji.v1.EmojiAdminService/ListImports) printf '%s\n' "tokuly.emoji.v1.ListImportsRequest" ;;
    tokuly.emoji.v1.EmojiAdminService/StartExport) printf '%s\n' "tokuly.emoji.v1.StartExportRequest" ;;
    tokuly.emoji.v1.EmojiAdminService/GetExport) printf '%s\n' "tokuly.emoji.v1.GetExportRequest" ;;
    tokuly.emoji.v1.EmojiAdminService/ListExports) printf '%s\n' "tokuly.emoji.v1.ListExportsRequest" ;;
    tokuly.emoji.v1.EmojiService/GetCatalog) printf '%s\n' "tokuly.emoji.v1.GetCatalogRequest" ;;
    tokuly.emoji.v1.EmojiService/GetCatalogChanges) printf '%s\n' "tokuly.emoji.v1.GetCatalogChangesRequest" ;;
    tokuly.emoji.v1.EmojiService/SearchEmoji) printf '%s\n' "tokuly.emoji.v1.SearchEmojiRequest" ;;
    tokuly.emoji.v1.EmojiService/ListPopularEmoji) printf '%s\n' "tokuly.emoji.v1.ListPopularEmojiRequest" ;;
    tokuly.emoji.v1.EmojiService/ListNewestEmoji) printf '%s\n' "tokuly.emoji.v1.ListNewestEmojiRequest" ;;
    tokuly.emoji.v1.EmojiService/GetEmoji) printf '%s\n' "tokuly.emoji.v1.GetEmojiRequest" ;;
    tokuly.emoji.v1.EmojiService/ListCategories) printf '%s\n' "tokuly.emoji.v1.ListCategoriesRequest" ;;
    tokuly.emoji.v1.EmojiService/ListAuthorEmoji) printf '%s\n' "tokuly.emoji.v1.ListAuthorEmojiRequest" ;;
    tokuly.emoji.v1.EmojiService/GetDeck) printf '%s\n' "tokuly.emoji.v1.GetDeckRequest" ;;
    tokuly.emoji.v1.EmojiService/SetDeck) printf '%s\n' "tokuly.emoji.v1.SetDeckRequest" ;;
    tokuly.emoji.v1.EmojiService/ResetDeck) printf '%s\n' "tokuly.emoji.v1.ResetDeckRequest" ;;
    tokuly.emoji.v1.EmojiService/RecordUse) printf '%s\n' "tokuly.emoji.v1.RecordUseRequest" ;;
    tokuly.emoji.v1.EmojiService/ListRecentEmoji) printf '%s\n' "tokuly.emoji.v1.ListRecentEmojiRequest" ;;
    tokuly.emoji.v1.EmojiService/ClearRecentEmoji) printf '%s\n' "tokuly.emoji.v1.ClearRecentEmojiRequest" ;;
    tokuly.emoji.v1.EmojiSubmissionService/GetSubmitterProfile) printf '%s\n' "tokuly.emoji.v1.GetSubmitterProfileRequest" ;;
    tokuly.emoji.v1.EmojiSubmissionService/CheckName) printf '%s\n' "tokuly.emoji.v1.CheckNameRequest" ;;
    tokuly.emoji.v1.EmojiSubmissionService/SubmitEmoji) printf '%s\n' "tokuly.emoji.v1.SubmitEmojiRequest" ;;
    tokuly.emoji.v1.EmojiSubmissionService/UpdateSubmission) printf '%s\n' "tokuly.emoji.v1.UpdateSubmissionRequest" ;;
    tokuly.emoji.v1.EmojiSubmissionService/WithdrawSubmission) printf '%s\n' "tokuly.emoji.v1.WithdrawSubmissionRequest" ;;
    tokuly.emoji.v1.EmojiSubmissionService/ListMySubmissions) printf '%s\n' "tokuly.emoji.v1.ListMySubmissionsRequest" ;;
    tokuly.engagement.v1.BookmarkService/AddBookmark) printf '%s\n' "tokuly.engagement.v1.AddBookmarkRequest" ;;
    tokuly.engagement.v1.BookmarkService/RemoveBookmark) printf '%s\n' "tokuly.engagement.v1.RemoveBookmarkRequest" ;;
    tokuly.engagement.v1.BookmarkService/ListBookmarks) printf '%s\n' "tokuly.engagement.v1.ListBookmarksRequest" ;;
    tokuly.engagement.v1.BookmarkService/ListCollections) printf '%s\n' "tokuly.engagement.v1.ListCollectionsRequest" ;;
    tokuly.engagement.v1.BookmarkService/CreateCollection) printf '%s\n' "tokuly.engagement.v1.CreateCollectionRequest" ;;
    tokuly.engagement.v1.BookmarkService/UpdateCollection) printf '%s\n' "tokuly.engagement.v1.UpdateCollectionRequest" ;;
    tokuly.engagement.v1.BookmarkService/DeleteCollection) printf '%s\n' "tokuly.engagement.v1.DeleteCollectionRequest" ;;
    tokuly.engagement.v1.CommentModerationService/ListReceivedComments) printf '%s\n' "tokuly.engagement.v1.ListReceivedCommentsRequest" ;;
    tokuly.engagement.v1.CommentModerationService/ApproveComment) printf '%s\n' "tokuly.engagement.v1.ApproveCommentRequest" ;;
    tokuly.engagement.v1.CommentModerationService/HideComment) printf '%s\n' "tokuly.engagement.v1.HideCommentRequest" ;;
    tokuly.engagement.v1.CommentModerationService/GetModerationSettings) printf '%s\n' "tokuly.engagement.v1.GetModerationSettingsRequest" ;;
    tokuly.engagement.v1.CommentModerationService/UpdateModerationSettings) printf '%s\n' "tokuly.engagement.v1.UpdateModerationSettingsRequest" ;;
    tokuly.engagement.v1.CommentModerationService/BlockCommenter) printf '%s\n' "tokuly.engagement.v1.BlockCommenterRequest" ;;
    tokuly.engagement.v1.CommentModerationService/UnblockCommenter) printf '%s\n' "tokuly.engagement.v1.UnblockCommenterRequest" ;;
    tokuly.engagement.v1.CommentModerationService/ListBlockedCommenters) printf '%s\n' "tokuly.engagement.v1.ListBlockedCommentersRequest" ;;
    tokuly.engagement.v1.CommentService/ListComments) printf '%s\n' "tokuly.engagement.v1.ListCommentsRequest" ;;
    tokuly.engagement.v1.CommentService/ListReplies) printf '%s\n' "tokuly.engagement.v1.ListRepliesRequest" ;;
    tokuly.engagement.v1.CommentService/GetComment) printf '%s\n' "tokuly.engagement.v1.GetCommentRequest" ;;
    tokuly.engagement.v1.CommentService/CreateComment) printf '%s\n' "tokuly.engagement.v1.CreateCommentRequest" ;;
    tokuly.engagement.v1.CommentService/UpdateComment) printf '%s\n' "tokuly.engagement.v1.UpdateCommentRequest" ;;
    tokuly.engagement.v1.CommentService/DeleteComment) printf '%s\n' "tokuly.engagement.v1.DeleteCommentRequest" ;;
    tokuly.engagement.v1.CommentService/PinComment) printf '%s\n' "tokuly.engagement.v1.PinCommentRequest" ;;
    tokuly.engagement.v1.CommentService/UnpinComment) printf '%s\n' "tokuly.engagement.v1.UnpinCommentRequest" ;;
    tokuly.engagement.v1.CommentService/SetCommentHeart) printf '%s\n' "tokuly.engagement.v1.SetCommentHeartRequest" ;;
    tokuly.engagement.v1.CommentService/ListMyComments) printf '%s\n' "tokuly.engagement.v1.ListMyCommentsRequest" ;;
    tokuly.engagement.v1.EngagementService/GetEngagement) printf '%s\n' "tokuly.engagement.v1.GetEngagementRequest" ;;
    tokuly.engagement.v1.EngagementService/BatchGetEngagement) printf '%s\n' "tokuly.engagement.v1.BatchGetEngagementRequest" ;;
    tokuly.engagement.v1.EngagementService/RecordShare) printf '%s\n' "tokuly.engagement.v1.RecordShareRequest" ;;
    tokuly.engagement.v1.EngagementService/GetShareStats) printf '%s\n' "tokuly.engagement.v1.GetShareStatsRequest" ;;
    tokuly.engagement.v1.ReactionService/SetReaction) printf '%s\n' "tokuly.engagement.v1.SetReactionRequest" ;;
    tokuly.engagement.v1.ReactionService/RemoveReaction) printf '%s\n' "tokuly.engagement.v1.RemoveReactionRequest" ;;
    tokuly.engagement.v1.ReactionService/ListReactions) printf '%s\n' "tokuly.engagement.v1.ListReactionsRequest" ;;
    tokuly.engagement.v1.ReactionService/ListMyReactions) printf '%s\n' "tokuly.engagement.v1.ListMyReactionsRequest" ;;
    tokuly.engagement.v1.ReactionService/GetReactionSettings) printf '%s\n' "tokuly.engagement.v1.GetReactionSettingsRequest" ;;
    tokuly.engagement.v1.ReactionService/UpdateReactionSettings) printf '%s\n' "tokuly.engagement.v1.UpdateReactionSettingsRequest" ;;
    tokuly.engagement.v1.ReportService/CreateReport) printf '%s\n' "tokuly.engagement.v1.CreateReportRequest" ;;
    tokuly.engagement.v1.ReportService/ListMyReports) printf '%s\n' "tokuly.engagement.v1.ListMyReportsRequest" ;;
    tokuly.federation.v1.FederationAdminService/ListInstances) printf '%s\n' "tokuly.federation.v1.ListInstancesRequest" ;;
    tokuly.federation.v1.FederationAdminService/SetInstancePolicy) printf '%s\n' "tokuly.federation.v1.SetInstancePolicyRequest" ;;
    tokuly.federation.v1.FederationAdminService/ListInstanceActions) printf '%s\n' "tokuly.federation.v1.ListInstanceActionsRequest" ;;
    tokuly.federation.v1.FederationService/GetFederationSettings) printf '%s\n' "tokuly.federation.v1.GetFederationSettingsRequest" ;;
    tokuly.federation.v1.FederationService/UpdateFederationSettings) printf '%s\n' "tokuly.federation.v1.UpdateFederationSettingsRequest" ;;
    tokuly.federation.v1.FederationService/RotateFederationKey) printf '%s\n' "tokuly.federation.v1.RotateFederationKeyRequest" ;;
    tokuly.federation.v1.FederationService/ListRemoteFollowers) printf '%s\n' "tokuly.federation.v1.ListRemoteFollowersRequest" ;;
    tokuly.federation.v1.FederationService/RemoveRemoteFollower) printf '%s\n' "tokuly.federation.v1.RemoveRemoteFollowerRequest" ;;
    tokuly.federation.v1.FederationService/LookUpRemoteAccount) printf '%s\n' "tokuly.federation.v1.LookUpRemoteAccountRequest" ;;
    tokuly.federation.v1.FederationService/FollowRemoteAccount) printf '%s\n' "tokuly.federation.v1.FollowRemoteAccountRequest" ;;
    tokuly.federation.v1.FederationService/UnfollowRemoteAccount) printf '%s\n' "tokuly.federation.v1.UnfollowRemoteAccountRequest" ;;
    tokuly.federation.v1.FederationService/ListRemoteFollowing) printf '%s\n' "tokuly.federation.v1.ListRemoteFollowingRequest" ;;
    tokuly.federation.v1.FederationService/BlockRemoteAccount) printf '%s\n' "tokuly.federation.v1.BlockRemoteAccountRequest" ;;
    tokuly.federation.v1.FederationService/UnblockRemoteAccount) printf '%s\n' "tokuly.federation.v1.UnblockRemoteAccountRequest" ;;
    tokuly.federation.v1.FederationService/HideRemoteServer) printf '%s\n' "tokuly.federation.v1.HideRemoteServerRequest" ;;
    tokuly.federation.v1.FederationService/UnhideRemoteServer) printf '%s\n' "tokuly.federation.v1.UnhideRemoteServerRequest" ;;
    tokuly.federation.v1.FederationService/ListHiddenRemoteServers) printf '%s\n' "tokuly.federation.v1.ListHiddenRemoteServersRequest" ;;
    tokuly.feed.v1.ActivityService/ListMyActivity) printf '%s\n' "tokuly.feed.v1.ListMyActivityRequest" ;;
    tokuly.feed.v1.ActivityService/DeleteActivity) printf '%s\n' "tokuly.feed.v1.DeleteActivityRequest" ;;
    tokuly.feed.v1.ActivityService/ClearActivity) printf '%s\n' "tokuly.feed.v1.ClearActivityRequest" ;;
    tokuly.feed.v1.ActivityService/ListUserActivity) printf '%s\n' "tokuly.feed.v1.ListUserActivityRequest" ;;
    tokuly.feed.v1.ActivityService/ListFriendsActivity) printf '%s\n' "tokuly.feed.v1.ListFriendsActivityRequest" ;;
    tokuly.feed.v1.ActivityService/GetActivityPreferences) printf '%s\n' "tokuly.feed.v1.GetActivityPreferencesRequest" ;;
    tokuly.feed.v1.ActivityService/SetActivityKindVisibility) printf '%s\n' "tokuly.feed.v1.SetActivityKindVisibilityRequest" ;;
    tokuly.feed.v1.HomeFeedService/ListHomeFeed) printf '%s\n' "tokuly.feed.v1.ListHomeFeedRequest" ;;
    tokuly.feed.v1.MapStoryService/ListMapStories) printf '%s\n' "tokuly.feed.v1.ListMapStoriesRequest" ;;
    tokuly.feed.v1.MapStoryService/GetMapStoryTray) printf '%s\n' "tokuly.feed.v1.GetMapStoryTrayRequest" ;;
    tokuly.feed.v1.MapStoryService/MarkMapStorySeen) printf '%s\n' "tokuly.feed.v1.MarkMapStorySeenRequest" ;;
    tokuly.feed.v1.NewsAdminService/ListManagedNewsSources) printf '%s\n' "tokuly.feed.v1.ListManagedNewsSourcesRequest" ;;
    tokuly.feed.v1.NewsAdminService/CreateNewsSource) printf '%s\n' "tokuly.feed.v1.CreateNewsSourceRequest" ;;
    tokuly.feed.v1.NewsAdminService/UpdateNewsSource) printf '%s\n' "tokuly.feed.v1.UpdateNewsSourceRequest" ;;
    tokuly.feed.v1.NewsAdminService/DeleteNewsSource) printf '%s\n' "tokuly.feed.v1.DeleteNewsSourceRequest" ;;
    tokuly.feed.v1.NewsAdminService/RefreshNewsSources) printf '%s\n' "tokuly.feed.v1.RefreshNewsSourcesRequest" ;;
    tokuly.feed.v1.NewsAdminService/RemoveNewsArticle) printf '%s\n' "tokuly.feed.v1.RemoveNewsArticleRequest" ;;
    tokuly.feed.v1.NewsService/ListNews) printf '%s\n' "tokuly.feed.v1.ListNewsRequest" ;;
    tokuly.feed.v1.NewsService/GetNewsArticle) printf '%s\n' "tokuly.feed.v1.GetNewsArticleRequest" ;;
    tokuly.feed.v1.NewsService/RecordNewsClick) printf '%s\n' "tokuly.feed.v1.RecordNewsClickRequest" ;;
    tokuly.feed.v1.NewsService/SendNewsFeedback) printf '%s\n' "tokuly.feed.v1.SendNewsFeedbackRequest" ;;
    tokuly.feed.v1.NewsService/ListNewsTags) printf '%s\n' "tokuly.feed.v1.ListNewsTagsRequest" ;;
    tokuly.feed.v1.NewsService/ResetNewsInterests) printf '%s\n' "tokuly.feed.v1.ResetNewsInterestsRequest" ;;
    tokuly.feed.v1.NewsService/ListNewsSources) printf '%s\n' "tokuly.feed.v1.ListNewsSourcesRequest" ;;
    tokuly.feed.v1.NewsService/GetNewsTrainingConsent) printf '%s\n' "tokuly.feed.v1.GetNewsTrainingConsentRequest" ;;
    tokuly.feed.v1.NewsService/SetNewsTrainingConsent) printf '%s\n' "tokuly.feed.v1.SetNewsTrainingConsentRequest" ;;
    tokuly.feed.v1.RecapService/GetRecap) printf '%s\n' "tokuly.feed.v1.GetRecapRequest" ;;
    tokuly.geo.v1.FootprintService/GetCells) printf '%s\n' "tokuly.geo.v1.GetCellsRequest" ;;
    tokuly.geo.v1.FootprintService/GetStats) printf '%s\n' "tokuly.geo.v1.GetFootprintStatsRequest" ;;
    tokuly.geo.v1.FootprintService/GetLeaderboard) printf '%s\n' "tokuly.geo.v1.GetLeaderboardRequest" ;;
    tokuly.geo.v1.FootprintService/GetRecap) printf '%s\n' "tokuly.geo.v1.GetRecapRequest" ;;
    tokuly.geo.v1.HistoryService/ListVisits) printf '%s\n' "tokuly.geo.v1.ListVisitsRequest" ;;
    tokuly.geo.v1.HistoryService/ListActiveDays) printf '%s\n' "tokuly.geo.v1.ListActiveDaysRequest" ;;
    tokuly.geo.v1.HistoryService/GetDay) printf '%s\n' "tokuly.geo.v1.GetDayRequest" ;;
    tokuly.geo.v1.HistoryService/GetRoute) printf '%s\n' "tokuly.geo.v1.GetRouteRequest" ;;
    tokuly.geo.v1.HistoryService/SetDayMemo) printf '%s\n' "tokuly.geo.v1.SetDayMemoRequest" ;;
    tokuly.geo.v1.HistoryService/ListNights) printf '%s\n' "tokuly.geo.v1.ListNightsRequest" ;;
    tokuly.geo.v1.HistoryService/GetStats) printf '%s\n' "tokuly.geo.v1.GetStatsRequest" ;;
    tokuly.geo.v1.HistoryService/DeleteHistory) printf '%s\n' "tokuly.geo.v1.DeleteHistoryRequest" ;;
    tokuly.geo.v1.ImportService/StartImport) printf '%s\n' "tokuly.geo.v1.StartImportRequest" ;;
    tokuly.geo.v1.ImportService/GetImport) printf '%s\n' "tokuly.geo.v1.GetImportRequest" ;;
    tokuly.geo.v1.ImportService/ListImports) printf '%s\n' "tokuly.geo.v1.ListImportsRequest" ;;
    tokuly.geo.v1.ImportService/SetImportShared) printf '%s\n' "tokuly.geo.v1.SetImportSharedRequest" ;;
    tokuly.geo.v1.ImportService/CancelImport) printf '%s\n' "tokuly.geo.v1.CancelImportRequest" ;;
    tokuly.geo.v1.ImportService/UndoImport) printf '%s\n' "tokuly.geo.v1.UndoImportRequest" ;;
    tokuly.geo.v1.LocationService/ReportLocations) printf '%s\n' "tokuly.geo.v1.ReportLocationsRequest" ;;
    tokuly.geo.v1.LocationService/StopSharing) printf '%s\n' "tokuly.geo.v1.StopSharingRequest" ;;
    tokuly.geo.v1.LocationService/ListFriendLocations) printf '%s\n' "tokuly.geo.v1.ListFriendLocationsRequest" ;;
    tokuly.geo.v1.LocationService/WatchFriendLocations) printf '%s\n' "tokuly.geo.v1.WatchFriendLocationsRequest" ;;
    tokuly.geo.v1.LocationService/GetMyLocation) printf '%s\n' "tokuly.geo.v1.GetMyLocationRequest" ;;
    tokuly.geo.v1.LocationService/GetGhostSettings) printf '%s\n' "tokuly.geo.v1.GetGhostSettingsRequest" ;;
    tokuly.geo.v1.LocationService/SetGhostMode) printf '%s\n' "tokuly.geo.v1.SetGhostModeRequest" ;;
    tokuly.geo.v1.LocationService/ListGatherings) printf '%s\n' "tokuly.geo.v1.ListGatheringsRequest" ;;
    tokuly.geo.v1.LocationService/CreateLiveShare) printf '%s\n' "tokuly.geo.v1.CreateLiveShareRequest" ;;
    tokuly.geo.v1.LocationService/ListLiveShares) printf '%s\n' "tokuly.geo.v1.ListLiveSharesRequest" ;;
    tokuly.geo.v1.LocationService/RevokeLiveShare) printf '%s\n' "tokuly.geo.v1.RevokeLiveShareRequest" ;;
    tokuly.geo.v1.LocationService/GetLiveShare) printf '%s\n' "tokuly.geo.v1.GetLiveShareRequest" ;;
    tokuly.geo.v1.LocationService/WatchLiveShare) printf '%s\n' "tokuly.geo.v1.WatchLiveShareRequest" ;;
    tokuly.geo.v1.PlaceService/ListMyPlaces) printf '%s\n' "tokuly.geo.v1.ListMyPlacesRequest" ;;
    tokuly.geo.v1.PlaceService/CreatePlace) printf '%s\n' "tokuly.geo.v1.CreatePlaceRequest" ;;
    tokuly.geo.v1.PlaceService/UpdatePlace) printf '%s\n' "tokuly.geo.v1.UpdatePlaceRequest" ;;
    tokuly.geo.v1.PlaceService/DeletePlace) printf '%s\n' "tokuly.geo.v1.DeletePlaceRequest" ;;
    tokuly.geo.v1.PlaceService/GetPlace) printf '%s\n' "tokuly.geo.v1.GetPlaceRequest" ;;
    tokuly.geo.v1.PlaceService/SearchPlaces) printf '%s\n' "tokuly.geo.v1.SearchPlacesRequest" ;;
    tokuly.geo.v1.PlaceService/ListPlaceSuggestions) printf '%s\n' "tokuly.geo.v1.ListPlaceSuggestionsRequest" ;;
    tokuly.geo.v1.PlaceService/DismissPlaceSuggestion) printf '%s\n' "tokuly.geo.v1.DismissPlaceSuggestionRequest" ;;
    tokuly.geo.v1.PlaceService/SavePlace) printf '%s\n' "tokuly.geo.v1.SavePlaceRequest" ;;
    tokuly.geo.v1.PlaceService/UnsavePlace) printf '%s\n' "tokuly.geo.v1.UnsavePlaceRequest" ;;
    tokuly.geo.v1.PlaceService/ListSavedPlaces) printf '%s\n' "tokuly.geo.v1.ListSavedPlacesRequest" ;;
    tokuly.geo.v1.PlaceService/ReverseGeocode) printf '%s\n' "tokuly.geo.v1.ReverseGeocodeRequest" ;;
    tokuly.geo.v1.PlaceService/CheckIn) printf '%s\n' "tokuly.geo.v1.CheckInRequest" ;;
    tokuly.geo.v1.SafetyService/CreatePlaceAlert) printf '%s\n' "tokuly.geo.v1.CreatePlaceAlertRequest" ;;
    tokuly.geo.v1.SafetyService/RespondPlaceAlert) printf '%s\n' "tokuly.geo.v1.RespondPlaceAlertRequest" ;;
    tokuly.geo.v1.SafetyService/ListPlaceAlerts) printf '%s\n' "tokuly.geo.v1.ListPlaceAlertsRequest" ;;
    tokuly.geo.v1.SafetyService/DeletePlaceAlert) printf '%s\n' "tokuly.geo.v1.DeletePlaceAlertRequest" ;;
    tokuly.geo.v1.SafetyService/TriggerSos) printf '%s\n' "tokuly.geo.v1.TriggerSosRequest" ;;
    tokuly.geo.v1.SafetyService/ResolveSos) printf '%s\n' "tokuly.geo.v1.ResolveSosRequest" ;;
    tokuly.geo.v1.SafetyService/GetActiveSos) printf '%s\n' "tokuly.geo.v1.GetActiveSosRequest" ;;
    tokuly.geo.v1.TripService/StartTrip) printf '%s\n' "tokuly.geo.v1.StartTripRequest" ;;
    tokuly.geo.v1.TripService/EndTrip) printf '%s\n' "tokuly.geo.v1.EndTripRequest" ;;
    tokuly.geo.v1.TripService/GetTrip) printf '%s\n' "tokuly.geo.v1.GetTripRequest" ;;
    tokuly.geo.v1.TripService/ListActiveTrips) printf '%s\n' "tokuly.geo.v1.ListActiveTripsRequest" ;;
    tokuly.geo.v1.TripService/GetDirections) printf '%s\n' "tokuly.geo.v1.GetDirectionsRequest" ;;
    tokuly.identity.v1.AccountService/GetMe) printf '%s\n' "tokuly.identity.v1.GetMeRequest" ;;
    tokuly.identity.v1.AccountService/UpdateProfile) printf '%s\n' "tokuly.identity.v1.UpdateProfileRequest" ;;
    tokuly.identity.v1.AccountService/SetStatus) printf '%s\n' "tokuly.identity.v1.SetStatusRequest" ;;
    tokuly.identity.v1.AccountService/GetSettings) printf '%s\n' "tokuly.identity.v1.GetSettingsRequest" ;;
    tokuly.identity.v1.AccountService/UpdateSettings) printf '%s\n' "tokuly.identity.v1.UpdateSettingsRequest" ;;
    tokuly.identity.v1.AccountService/SetBirthdate) printf '%s\n' "tokuly.identity.v1.SetBirthdateRequest" ;;
    tokuly.identity.v1.AccountService/ChangePassword) printf '%s\n' "tokuly.identity.v1.ChangePasswordRequest" ;;
    tokuly.identity.v1.AccountService/ChangeEmail) printf '%s\n' "tokuly.identity.v1.ChangeEmailRequest" ;;
    tokuly.identity.v1.AccountService/ListSessions) printf '%s\n' "tokuly.identity.v1.ListSessionsRequest" ;;
    tokuly.identity.v1.AccountService/RevokeSession) printf '%s\n' "tokuly.identity.v1.RevokeSessionRequest" ;;
    tokuly.identity.v1.AccountService/ListPasskeys) printf '%s\n' "tokuly.identity.v1.ListPasskeysRequest" ;;
    tokuly.identity.v1.AccountService/DeletePasskey) printf '%s\n' "tokuly.identity.v1.DeletePasskeyRequest" ;;
    tokuly.identity.v1.AccountService/BeginTotpSetup) printf '%s\n' "tokuly.identity.v1.BeginTotpSetupRequest" ;;
    tokuly.identity.v1.AccountService/EnableTotp) printf '%s\n' "tokuly.identity.v1.EnableTotpRequest" ;;
    tokuly.identity.v1.AccountService/DisableTotp) printf '%s\n' "tokuly.identity.v1.DisableTotpRequest" ;;
    tokuly.identity.v1.AccountService/ListSecurityEvents) printf '%s\n' "tokuly.identity.v1.ListSecurityEventsRequest" ;;
    tokuly.identity.v1.AccountService/RequestAccountDeletion) printf '%s\n' "tokuly.identity.v1.RequestAccountDeletionRequest" ;;
    tokuly.identity.v1.AccountService/CancelAccountDeletion) printf '%s\n' "tokuly.identity.v1.CancelAccountDeletionRequest" ;;
    tokuly.identity.v1.AccountService/RequestDataExport) printf '%s\n' "tokuly.identity.v1.RequestDataExportRequest" ;;
    tokuly.identity.v1.AccountService/ListDataExports) printf '%s\n' "tokuly.identity.v1.ListDataExportsRequest" ;;
    tokuly.identity.v1.AccountService/ListConnections) printf '%s\n' "tokuly.identity.v1.ListConnectionsRequest" ;;
    tokuly.identity.v1.AccountService/BeginConnection) printf '%s\n' "tokuly.identity.v1.BeginConnectionRequest" ;;
    tokuly.identity.v1.AccountService/FinishConnection) printf '%s\n' "tokuly.identity.v1.FinishConnectionRequest" ;;
    tokuly.identity.v1.AccountService/DeleteConnection) printf '%s\n' "tokuly.identity.v1.DeleteConnectionRequest" ;;
    tokuly.identity.v1.AccountService/UpdateProfileExtras) printf '%s\n' "tokuly.identity.v1.UpdateProfileExtrasRequest" ;;
    tokuly.identity.v1.AccountService/PinSong) printf '%s\n' "tokuly.identity.v1.PinSongRequest" ;;
    tokuly.identity.v1.AccountService/RecheckProfileLinks) printf '%s\n' "tokuly.identity.v1.RecheckProfileLinksRequest" ;;
    tokuly.identity.v1.AuthService/SignUp) printf '%s\n' "tokuly.identity.v1.SignUpRequest" ;;
    tokuly.identity.v1.AuthService/SignIn) printf '%s\n' "tokuly.identity.v1.SignInRequest" ;;
    tokuly.identity.v1.AuthService/RefreshToken) printf '%s\n' "tokuly.identity.v1.RefreshTokenRequest" ;;
    tokuly.identity.v1.AuthService/SignOut) printf '%s\n' "tokuly.identity.v1.SignOutRequest" ;;
    tokuly.identity.v1.AuthService/CheckHandle) printf '%s\n' "tokuly.identity.v1.CheckHandleRequest" ;;
    tokuly.identity.v1.AuthService/GetAuthCapabilities) printf '%s\n' "tokuly.identity.v1.GetAuthCapabilitiesRequest" ;;
    tokuly.identity.v1.AuthService/BeginPasskeyRegistration) printf '%s\n' "tokuly.identity.v1.BeginPasskeyRegistrationRequest" ;;
    tokuly.identity.v1.AuthService/FinishPasskeyRegistration) printf '%s\n' "tokuly.identity.v1.FinishPasskeyRegistrationRequest" ;;
    tokuly.identity.v1.AuthService/BeginPasskeySignIn) printf '%s\n' "tokuly.identity.v1.BeginPasskeySignInRequest" ;;
    tokuly.identity.v1.AuthService/FinishPasskeySignIn) printf '%s\n' "tokuly.identity.v1.FinishPasskeySignInRequest" ;;
    tokuly.identity.v1.AuthService/RequestEmailVerification) printf '%s\n' "tokuly.identity.v1.RequestEmailVerificationRequest" ;;
    tokuly.identity.v1.AuthService/VerifyEmail) printf '%s\n' "tokuly.identity.v1.VerifyEmailRequest" ;;
    tokuly.identity.v1.AuthService/RequestPasswordReset) printf '%s\n' "tokuly.identity.v1.RequestPasswordResetRequest" ;;
    tokuly.identity.v1.AuthService/ResetPassword) printf '%s\n' "tokuly.identity.v1.ResetPasswordRequest" ;;
    tokuly.identity.v1.AuthService/StartDeviceLogin) printf '%s\n' "tokuly.identity.v1.StartDeviceLoginRequest" ;;
    tokuly.identity.v1.AuthService/PollDeviceLogin) printf '%s\n' "tokuly.identity.v1.PollDeviceLoginRequest" ;;
    tokuly.identity.v1.AuthService/GetDeviceLogin) printf '%s\n' "tokuly.identity.v1.GetDeviceLoginRequest" ;;
    tokuly.identity.v1.AuthService/ApproveDeviceLogin) printf '%s\n' "tokuly.identity.v1.ApproveDeviceLoginRequest" ;;
    tokuly.identity.v1.AuthService/ListDeviceAccounts) printf '%s\n' "tokuly.identity.v1.ListDeviceAccountsRequest" ;;
    tokuly.identity.v1.AuthService/SwitchAccount) printf '%s\n' "tokuly.identity.v1.SwitchAccountRequest" ;;
    tokuly.identity.v1.AuthService/RemoveDeviceAccount) printf '%s\n' "tokuly.identity.v1.RemoveDeviceAccountRequest" ;;
    tokuly.identity.v1.AuthService/CreateWebHandoff) printf '%s\n' "tokuly.identity.v1.CreateWebHandoffRequest" ;;
    tokuly.identity.v1.ProfileService/GetProfile) printf '%s\n' "tokuly.identity.v1.GetProfileRequest" ;;
    tokuly.identity.v1.ProfileService/BatchGetUsers) printf '%s\n' "tokuly.identity.v1.BatchGetUsersRequest" ;;
    tokuly.identity.v1.ProfileService/SearchUsers) printf '%s\n' "tokuly.identity.v1.SearchUsersRequest" ;;
    tokuly.identity.v1.ProfileService/RecordProfileView) printf '%s\n' "tokuly.identity.v1.RecordProfileViewRequest" ;;
    tokuly.identity.v1.ProfileService/GetProfileViews) printf '%s\n' "tokuly.identity.v1.GetProfileViewsRequest" ;;
    tokuly.identity.v1.ProfileService/ListProfilePrompts) printf '%s\n' "tokuly.identity.v1.ListProfilePromptsRequest" ;;
    tokuly.identity.v1.ProfileService/SuggestProfileTags) printf '%s\n' "tokuly.identity.v1.SuggestProfileTagsRequest" ;;
    tokuly.live.v1.ClipService/CreateClip) printf '%s\n' "tokuly.live.v1.CreateClipRequest" ;;
    tokuly.live.v1.ClipService/GetClip) printf '%s\n' "tokuly.live.v1.GetClipRequest" ;;
    tokuly.live.v1.ClipService/UpdateClip) printf '%s\n' "tokuly.live.v1.UpdateClipRequest" ;;
    tokuly.live.v1.ClipService/DeleteClip) printf '%s\n' "tokuly.live.v1.DeleteClipRequest" ;;
    tokuly.live.v1.ClipService/ListClips) printf '%s\n' "tokuly.live.v1.ListClipsRequest" ;;
    tokuly.live.v1.LiveAnalyticsService/GetRealtimeStats) printf '%s\n' "tokuly.live.v1.GetRealtimeStatsRequest" ;;
    tokuly.live.v1.LiveAnalyticsService/GetStreamAnalytics) printf '%s\n' "tokuly.live.v1.GetStreamAnalyticsRequest" ;;
    tokuly.live.v1.LiveAnalyticsService/ListStreamReports) printf '%s\n' "tokuly.live.v1.ListStreamReportsRequest" ;;
    tokuly.live.v1.LiveChatService/SendChatMessage) printf '%s\n' "tokuly.live.v1.SendChatMessageRequest" ;;
    tokuly.live.v1.LiveChatService/ListChatMessages) printf '%s\n' "tokuly.live.v1.ListChatMessagesRequest" ;;
    tokuly.live.v1.LiveChatService/ListChatReplay) printf '%s\n' "tokuly.live.v1.ListChatReplayRequest" ;;
    tokuly.live.v1.LiveChatService/DeleteChatMessage) printf '%s\n' "tokuly.live.v1.DeleteChatMessageRequest" ;;
    tokuly.live.v1.LiveChatService/PinChatMessage) printf '%s\n' "tokuly.live.v1.PinChatMessageRequest" ;;
    tokuly.live.v1.LiveChatService/UnpinChatMessage) printf '%s\n' "tokuly.live.v1.UnpinChatMessageRequest" ;;
    tokuly.live.v1.LiveChatService/UpdateChatSettings) printf '%s\n' "tokuly.live.v1.UpdateChatSettingsRequest" ;;
    tokuly.live.v1.LiveChatService/GetBannedWords) printf '%s\n' "tokuly.live.v1.GetBannedWordsRequest" ;;
    tokuly.live.v1.LiveChatService/SetBannedWords) printf '%s\n' "tokuly.live.v1.SetBannedWordsRequest" ;;
    tokuly.live.v1.LiveChatService/RestrictChatUser) printf '%s\n' "tokuly.live.v1.RestrictChatUserRequest" ;;
    tokuly.live.v1.LiveChatService/UnrestrictChatUser) printf '%s\n' "tokuly.live.v1.UnrestrictChatUserRequest" ;;
    tokuly.live.v1.LiveChatService/ListChatRestrictions) printf '%s\n' "tokuly.live.v1.ListChatRestrictionsRequest" ;;
    tokuly.live.v1.LiveChatService/AddModerator) printf '%s\n' "tokuly.live.v1.AddModeratorRequest" ;;
    tokuly.live.v1.LiveChatService/RemoveModerator) printf '%s\n' "tokuly.live.v1.RemoveModeratorRequest" ;;
    tokuly.live.v1.LiveChatService/ListModerators) printf '%s\n' "tokuly.live.v1.ListModeratorsRequest" ;;
    tokuly.live.v1.LiveGiftService/GetGiftTiers) printf '%s\n' "tokuly.live.v1.GetGiftTiersRequest" ;;
    tokuly.live.v1.LiveGiftService/SendGift) printf '%s\n' "tokuly.live.v1.SendGiftRequest" ;;
    tokuly.live.v1.LiveGiftService/ListSentGifts) printf '%s\n' "tokuly.live.v1.ListSentGiftsRequest" ;;
    tokuly.live.v1.LiveGiftService/ListReceivedGifts) printf '%s\n' "tokuly.live.v1.ListReceivedGiftsRequest" ;;
    tokuly.live.v1.LiveGiftService/ListTopSupporters) printf '%s\n' "tokuly.live.v1.ListTopSupportersRequest" ;;
    tokuly.live.v1.LivePollService/CreatePoll) printf '%s\n' "tokuly.live.v1.CreatePollRequest" ;;
    tokuly.live.v1.LivePollService/VotePoll) printf '%s\n' "tokuly.live.v1.VotePollRequest" ;;
    tokuly.live.v1.LivePollService/EndPoll) printf '%s\n' "tokuly.live.v1.EndPollRequest" ;;
    tokuly.live.v1.LivePollService/ListPolls) printf '%s\n' "tokuly.live.v1.ListPollsRequest" ;;
    tokuly.live.v1.LiveStreamService/CreateStream) printf '%s\n' "tokuly.live.v1.CreateStreamRequest" ;;
    tokuly.live.v1.LiveStreamService/UpdateStream) printf '%s\n' "tokuly.live.v1.UpdateStreamRequest" ;;
    tokuly.live.v1.LiveStreamService/DeleteStream) printf '%s\n' "tokuly.live.v1.DeleteStreamRequest" ;;
    tokuly.live.v1.LiveStreamService/GetStream) printf '%s\n' "tokuly.live.v1.GetStreamRequest" ;;
    tokuly.live.v1.LiveStreamService/ListChannelStreams) printf '%s\n' "tokuly.live.v1.ListChannelStreamsRequest" ;;
    tokuly.live.v1.LiveStreamService/ListLiveStreams) printf '%s\n' "tokuly.live.v1.ListLiveStreamsRequest" ;;
    tokuly.live.v1.LiveStreamService/ListUpcomingStreams) printf '%s\n' "tokuly.live.v1.ListUpcomingStreamsRequest" ;;
    tokuly.live.v1.LiveStreamService/ListSubscribedStreams) printf '%s\n' "tokuly.live.v1.ListSubscribedStreamsRequest" ;;
    tokuly.live.v1.LiveStreamService/ListFriendStreams) printf '%s\n' "tokuly.live.v1.ListFriendStreamsRequest" ;;
    tokuly.live.v1.LiveStreamService/GetIngestInfo) printf '%s\n' "tokuly.live.v1.GetIngestInfoRequest" ;;
    tokuly.live.v1.LiveStreamService/RotateStreamKey) printf '%s\n' "tokuly.live.v1.RotateStreamKeyRequest" ;;
    tokuly.live.v1.LiveStreamService/StartStream) printf '%s\n' "tokuly.live.v1.StartStreamRequest" ;;
    tokuly.live.v1.LiveStreamService/EndStream) printf '%s\n' "tokuly.live.v1.EndStreamRequest" ;;
    tokuly.live.v1.LiveStreamService/SetReminder) printf '%s\n' "tokuly.live.v1.SetReminderRequest" ;;
    tokuly.live.v1.LiveStreamService/ReportWatching) printf '%s\n' "tokuly.live.v1.ReportWatchingRequest" ;;
    tokuly.live.v1.LiveStreamService/ListViewers) printf '%s\n' "tokuly.live.v1.ListViewersRequest" ;;
    tokuly.live.v1.LiveStreamService/RaidStream) printf '%s\n' "tokuly.live.v1.RaidStreamRequest" ;;
    tokuly.live.v1.LiveStreamService/GetRaidSettings) printf '%s\n' "tokuly.live.v1.GetRaidSettingsRequest" ;;
    tokuly.live.v1.LiveStreamService/SetRaidSettings) printf '%s\n' "tokuly.live.v1.SetRaidSettingsRequest" ;;
    tokuly.live.v1.OverlayService/ListOverlayPresets) printf '%s\n' "tokuly.live.v1.ListOverlayPresetsRequest" ;;
    tokuly.live.v1.OverlayService/ListOverlays) printf '%s\n' "tokuly.live.v1.ListOverlaysRequest" ;;
    tokuly.live.v1.OverlayService/CreateOverlay) printf '%s\n' "tokuly.live.v1.CreateOverlayRequest" ;;
    tokuly.live.v1.OverlayService/UpdateOverlay) printf '%s\n' "tokuly.live.v1.UpdateOverlayRequest" ;;
    tokuly.live.v1.OverlayService/DeleteOverlay) printf '%s\n' "tokuly.live.v1.DeleteOverlayRequest" ;;
    tokuly.live.v1.OverlayService/RotateOverlayToken) printf '%s\n' "tokuly.live.v1.RotateOverlayTokenRequest" ;;
    tokuly.live.v1.OverlayService/GetOverlay) printf '%s\n' "tokuly.live.v1.GetOverlayRequest" ;;
    tokuly.live.v1.OverlayService/SendTestAlert) printf '%s\n' "tokuly.live.v1.SendTestAlertRequest" ;;
    tokuly.media.v1.MediaService/CreateUpload) printf '%s\n' "tokuly.media.v1.CreateUploadRequest" ;;
    tokuly.media.v1.MediaService/GetUploadParts) printf '%s\n' "tokuly.media.v1.GetUploadPartsRequest" ;;
    tokuly.media.v1.MediaService/CompleteUpload) printf '%s\n' "tokuly.media.v1.CompleteUploadRequest" ;;
    tokuly.media.v1.MediaService/AbortUpload) printf '%s\n' "tokuly.media.v1.AbortUploadRequest" ;;
    tokuly.media.v1.MediaService/GetAsset) printf '%s\n' "tokuly.media.v1.GetAssetRequest" ;;
    tokuly.media.v1.MediaService/BatchGetAssets) printf '%s\n' "tokuly.media.v1.BatchGetAssetsRequest" ;;
    tokuly.media.v1.MediaService/WatchAsset) printf '%s\n' "tokuly.media.v1.WatchAssetRequest" ;;
    tokuly.media.v1.MediaService/DeleteAsset) printf '%s\n' "tokuly.media.v1.DeleteAssetRequest" ;;
    tokuly.media.v1.MediaService/GetLinkPreview) printf '%s\n' "tokuly.media.v1.GetLinkPreviewRequest" ;;
    tokuly.moments.v1.MomentAdminService/ListPromptRegions) printf '%s\n' "tokuly.moments.v1.ListPromptRegionsRequest" ;;
    tokuly.moments.v1.MomentAdminService/SendPromptNow) printf '%s\n' "tokuly.moments.v1.SendPromptNowRequest" ;;
    tokuly.moments.v1.MomentReactionService/React) printf '%s\n' "tokuly.moments.v1.ReactRequest" ;;
    tokuly.moments.v1.MomentReactionService/RemoveReaction) printf '%s\n' "tokuly.moments.v1.RemoveReactionRequest" ;;
    tokuly.moments.v1.MomentReactionService/ListReactions) printf '%s\n' "tokuly.moments.v1.ListReactionsRequest" ;;
    tokuly.moments.v1.MomentReactionService/ListRealmojis) printf '%s\n' "tokuly.moments.v1.ListRealmojisRequest" ;;
    tokuly.moments.v1.MomentReactionService/SetRealmoji) printf '%s\n' "tokuly.moments.v1.SetRealmojiRequest" ;;
    tokuly.moments.v1.MomentReactionService/DeleteRealmoji) printf '%s\n' "tokuly.moments.v1.DeleteRealmojiRequest" ;;
    tokuly.moments.v1.MomentService/GetToday) printf '%s\n' "tokuly.moments.v1.GetTodayRequest" ;;
    tokuly.moments.v1.MomentService/PostMoment) printf '%s\n' "tokuly.moments.v1.PostMomentRequest" ;;
    tokuly.moments.v1.MomentService/DeleteMoment) printf '%s\n' "tokuly.moments.v1.DeleteMomentRequest" ;;
    tokuly.moments.v1.MomentService/GetMoment) printf '%s\n' "tokuly.moments.v1.GetMomentRequest" ;;
    tokuly.moments.v1.MomentService/ListFriendMoments) printf '%s\n' "tokuly.moments.v1.ListFriendMomentsRequest" ;;
    tokuly.moments.v1.MomentService/ListMapMoments) printf '%s\n' "tokuly.moments.v1.ListMapMomentsRequest" ;;
    tokuly.moments.v1.MomentService/GetCalendar) printf '%s\n' "tokuly.moments.v1.GetCalendarRequest" ;;
    tokuly.moments.v1.MomentService/GetMomentSettings) printf '%s\n' "tokuly.moments.v1.GetMomentSettingsRequest" ;;
    tokuly.moments.v1.MomentService/UpdateMomentSettings) printf '%s\n' "tokuly.moments.v1.UpdateMomentSettingsRequest" ;;
    tokuly.notes.v1.AntennaService/CreateAntenna) printf '%s\n' "tokuly.notes.v1.CreateAntennaRequest" ;;
    tokuly.notes.v1.AntennaService/UpdateAntenna) printf '%s\n' "tokuly.notes.v1.UpdateAntennaRequest" ;;
    tokuly.notes.v1.AntennaService/DeleteAntenna) printf '%s\n' "tokuly.notes.v1.DeleteAntennaRequest" ;;
    tokuly.notes.v1.AntennaService/GetAntenna) printf '%s\n' "tokuly.notes.v1.GetAntennaRequest" ;;
    tokuly.notes.v1.AntennaService/ListAntennas) printf '%s\n' "tokuly.notes.v1.ListAntennasRequest" ;;
    tokuly.notes.v1.AntennaService/GetAntennaTimeline) printf '%s\n' "tokuly.notes.v1.GetAntennaTimelineRequest" ;;
    tokuly.notes.v1.ClipService/CreateClip) printf '%s\n' "tokuly.notes.v1.CreateClipRequest" ;;
    tokuly.notes.v1.ClipService/UpdateClip) printf '%s\n' "tokuly.notes.v1.UpdateClipRequest" ;;
    tokuly.notes.v1.ClipService/DeleteClip) printf '%s\n' "tokuly.notes.v1.DeleteClipRequest" ;;
    tokuly.notes.v1.ClipService/GetClip) printf '%s\n' "tokuly.notes.v1.GetClipRequest" ;;
    tokuly.notes.v1.ClipService/ListClips) printf '%s\n' "tokuly.notes.v1.ListClipsRequest" ;;
    tokuly.notes.v1.ClipService/AddNoteToClip) printf '%s\n' "tokuly.notes.v1.AddNoteToClipRequest" ;;
    tokuly.notes.v1.ClipService/RemoveNoteFromClip) printf '%s\n' "tokuly.notes.v1.RemoveNoteFromClipRequest" ;;
    tokuly.notes.v1.ClipService/GetClipNotes) printf '%s\n' "tokuly.notes.v1.GetClipNotesRequest" ;;
    tokuly.notes.v1.ClipService/ListNoteClips) printf '%s\n' "tokuly.notes.v1.ListNoteClipsRequest" ;;
    tokuly.notes.v1.NoteChannelService/CreateChannel) printf '%s\n' "tokuly.notes.v1.CreateChannelRequest" ;;
    tokuly.notes.v1.NoteChannelService/UpdateChannel) printf '%s\n' "tokuly.notes.v1.UpdateChannelRequest" ;;
    tokuly.notes.v1.NoteChannelService/ArchiveChannel) printf '%s\n' "tokuly.notes.v1.ArchiveChannelRequest" ;;
    tokuly.notes.v1.NoteChannelService/GetChannel) printf '%s\n' "tokuly.notes.v1.GetChannelRequest" ;;
    tokuly.notes.v1.NoteChannelService/ListChannels) printf '%s\n' "tokuly.notes.v1.ListChannelsRequest" ;;
    tokuly.notes.v1.NoteChannelService/FollowChannel) printf '%s\n' "tokuly.notes.v1.FollowChannelRequest" ;;
    tokuly.notes.v1.NoteChannelService/UnfollowChannel) printf '%s\n' "tokuly.notes.v1.UnfollowChannelRequest" ;;
    tokuly.notes.v1.NoteChannelService/AddChannelModerator) printf '%s\n' "tokuly.notes.v1.AddChannelModeratorRequest" ;;
    tokuly.notes.v1.NoteChannelService/RemoveChannelModerator) printf '%s\n' "tokuly.notes.v1.RemoveChannelModeratorRequest" ;;
    tokuly.notes.v1.NoteChannelService/ListChannelModerators) printf '%s\n' "tokuly.notes.v1.ListChannelModeratorsRequest" ;;
    tokuly.notes.v1.NoteChannelService/PinChannelNote) printf '%s\n' "tokuly.notes.v1.PinChannelNoteRequest" ;;
    tokuly.notes.v1.NoteChannelService/UnpinChannelNote) printf '%s\n' "tokuly.notes.v1.UnpinChannelNoteRequest" ;;
    tokuly.notes.v1.NoteChannelService/RemoveChannelNote) printf '%s\n' "tokuly.notes.v1.RemoveChannelNoteRequest" ;;
    tokuly.notes.v1.NoteChannelService/GetChannelTimeline) printf '%s\n' "tokuly.notes.v1.GetChannelTimelineRequest" ;;
    tokuly.notes.v1.NoteDraftService/SaveDraft) printf '%s\n' "tokuly.notes.v1.SaveDraftRequest" ;;
    tokuly.notes.v1.NoteDraftService/GetDraft) printf '%s\n' "tokuly.notes.v1.GetDraftRequest" ;;
    tokuly.notes.v1.NoteDraftService/ListDrafts) printf '%s\n' "tokuly.notes.v1.ListDraftsRequest" ;;
    tokuly.notes.v1.NoteDraftService/DeleteDraft) printf '%s\n' "tokuly.notes.v1.DeleteDraftRequest" ;;
    tokuly.notes.v1.NoteDraftService/PublishDraft) printf '%s\n' "tokuly.notes.v1.PublishDraftRequest" ;;
    tokuly.notes.v1.NoteListService/CreateList) printf '%s\n' "tokuly.notes.v1.CreateListRequest" ;;
    tokuly.notes.v1.NoteListService/UpdateList) printf '%s\n' "tokuly.notes.v1.UpdateListRequest" ;;
    tokuly.notes.v1.NoteListService/DeleteList) printf '%s\n' "tokuly.notes.v1.DeleteListRequest" ;;
    tokuly.notes.v1.NoteListService/GetList) printf '%s\n' "tokuly.notes.v1.GetListRequest" ;;
    tokuly.notes.v1.NoteListService/ListLists) printf '%s\n' "tokuly.notes.v1.ListListsRequest" ;;
    tokuly.notes.v1.NoteListService/ListFollowedLists) printf '%s\n' "tokuly.notes.v1.ListFollowedListsRequest" ;;
    tokuly.notes.v1.NoteListService/ListListsContainingMe) printf '%s\n' "tokuly.notes.v1.ListListsContainingMeRequest" ;;
    tokuly.notes.v1.NoteListService/AddListMembers) printf '%s\n' "tokuly.notes.v1.AddListMembersRequest" ;;
    tokuly.notes.v1.NoteListService/RemoveListMembers) printf '%s\n' "tokuly.notes.v1.RemoveListMembersRequest" ;;
    tokuly.notes.v1.NoteListService/ListListMembers) printf '%s\n' "tokuly.notes.v1.ListListMembersRequest" ;;
    tokuly.notes.v1.NoteListService/LeaveList) printf '%s\n' "tokuly.notes.v1.LeaveListRequest" ;;
    tokuly.notes.v1.NoteListService/FollowList) printf '%s\n' "tokuly.notes.v1.FollowListRequest" ;;
    tokuly.notes.v1.NoteListService/UnfollowList) printf '%s\n' "tokuly.notes.v1.UnfollowListRequest" ;;
    tokuly.notes.v1.NoteListService/GetListTimeline) printf '%s\n' "tokuly.notes.v1.GetListTimelineRequest" ;;
    tokuly.notes.v1.NoteMuteService/GetMuteSettings) printf '%s\n' "tokuly.notes.v1.GetMuteSettingsRequest" ;;
    tokuly.notes.v1.NoteMuteService/UpdateMutedWords) printf '%s\n' "tokuly.notes.v1.UpdateMutedWordsRequest" ;;
    tokuly.notes.v1.NoteMuteService/MuteThread) printf '%s\n' "tokuly.notes.v1.MuteThreadRequest" ;;
    tokuly.notes.v1.NoteMuteService/UnmuteThread) printf '%s\n' "tokuly.notes.v1.UnmuteThreadRequest" ;;
    tokuly.notes.v1.NoteMuteService/HideRenotesFrom) printf '%s\n' "tokuly.notes.v1.HideRenotesFromRequest" ;;
    tokuly.notes.v1.NoteMuteService/ShowRenotesFrom) printf '%s\n' "tokuly.notes.v1.ShowRenotesFromRequest" ;;
    tokuly.notes.v1.NoteService/GetNoteRules) printf '%s\n' "tokuly.notes.v1.GetNoteRulesRequest" ;;
    tokuly.notes.v1.NoteService/AgreeToNoteRules) printf '%s\n' "tokuly.notes.v1.AgreeToNoteRulesRequest" ;;
    tokuly.notes.v1.NoteService/CreateNote) printf '%s\n' "tokuly.notes.v1.CreateNoteRequest" ;;
    tokuly.notes.v1.NoteService/DeleteNote) printf '%s\n' "tokuly.notes.v1.DeleteNoteRequest" ;;
    tokuly.notes.v1.NoteService/SetNoteVisibility) printf '%s\n' "tokuly.notes.v1.SetNoteVisibilityRequest" ;;
    tokuly.notes.v1.NoteService/PinNote) printf '%s\n' "tokuly.notes.v1.PinNoteRequest" ;;
    tokuly.notes.v1.NoteService/UnpinNote) printf '%s\n' "tokuly.notes.v1.UnpinNoteRequest" ;;
    tokuly.notes.v1.NoteService/EditNote) printf '%s\n' "tokuly.notes.v1.EditNoteRequest" ;;
    tokuly.notes.v1.NoteService/ListNoteEdits) printf '%s\n' "tokuly.notes.v1.ListNoteEditsRequest" ;;
    tokuly.notes.v1.NoteService/RedraftNote) printf '%s\n' "tokuly.notes.v1.RedraftNoteRequest" ;;
    tokuly.notes.v1.NoteService/VotePoll) printf '%s\n' "tokuly.notes.v1.VotePollRequest" ;;
    tokuly.notes.v1.NoteService/GetNoteAnalytics) printf '%s\n' "tokuly.notes.v1.GetNoteAnalyticsRequest" ;;
    tokuly.notes.v1.NoteService/GetNote) printf '%s\n' "tokuly.notes.v1.GetNoteRequest" ;;
    tokuly.notes.v1.NoteService/BatchGetNotes) printf '%s\n' "tokuly.notes.v1.BatchGetNotesRequest" ;;
    tokuly.notes.v1.NoteService/GetNoteThread) printf '%s\n' "tokuly.notes.v1.GetNoteThreadRequest" ;;
    tokuly.notes.v1.NoteService/ListNoteQuotes) printf '%s\n' "tokuly.notes.v1.ListNoteQuotesRequest" ;;
    tokuly.notes.v1.NoteService/RecordNoteViews) printf '%s\n' "tokuly.notes.v1.RecordNoteViewsRequest" ;;
    tokuly.notes.v1.NoteService/LikeNote) printf '%s\n' "tokuly.notes.v1.LikeNoteRequest" ;;
    tokuly.notes.v1.NoteService/UnlikeNote) printf '%s\n' "tokuly.notes.v1.UnlikeNoteRequest" ;;
    tokuly.notes.v1.NoteService/RenoteNote) printf '%s\n' "tokuly.notes.v1.RenoteNoteRequest" ;;
    tokuly.notes.v1.NoteService/UndoRenote) printf '%s\n' "tokuly.notes.v1.UndoRenoteRequest" ;;
    tokuly.notes.v1.NoteService/ListNoteLikers) printf '%s\n' "tokuly.notes.v1.ListNoteLikersRequest" ;;
    tokuly.notes.v1.NoteService/ListNoteRenoters) printf '%s\n' "tokuly.notes.v1.ListNoteRenotersRequest" ;;
    tokuly.notes.v1.NoteService/GetHomeTimeline) printf '%s\n' "tokuly.notes.v1.GetHomeTimelineRequest" ;;
    tokuly.notes.v1.NoteService/GetFollowingTimeline) printf '%s\n' "tokuly.notes.v1.GetFollowingTimelineRequest" ;;
    tokuly.notes.v1.NoteService/GetGlobalTimeline) printf '%s\n' "tokuly.notes.v1.GetGlobalTimelineRequest" ;;
    tokuly.notes.v1.NoteService/GetUserTimeline) printf '%s\n' "tokuly.notes.v1.GetUserTimelineRequest" ;;
    tokuly.notes.v1.NoteService/GetHashtagTimeline) printf '%s\n' "tokuly.notes.v1.GetHashtagTimelineRequest" ;;
    tokuly.notes.v1.NoteService/GetMentionsTimeline) printf '%s\n' "tokuly.notes.v1.GetMentionsTimelineRequest" ;;
    tokuly.notes.v1.NoteService/ListTrendingHashtags) printf '%s\n' "tokuly.notes.v1.ListTrendingHashtagsRequest" ;;
    tokuly.notes.v1.NoteService/ListTrendingNotes) printf '%s\n' "tokuly.notes.v1.ListTrendingNotesRequest" ;;
    tokuly.notes.v1.NoteService/SearchHashtags) printf '%s\n' "tokuly.notes.v1.SearchHashtagsRequest" ;;
    tokuly.notes.v1.StoryService/CreateStory) printf '%s\n' "tokuly.notes.v1.CreateStoryRequest" ;;
    tokuly.notes.v1.StoryService/DeleteStory) printf '%s\n' "tokuly.notes.v1.DeleteStoryRequest" ;;
    tokuly.notes.v1.StoryService/GetStory) printf '%s\n' "tokuly.notes.v1.GetStoryRequest" ;;
    tokuly.notes.v1.StoryService/GetStoryTray) printf '%s\n' "tokuly.notes.v1.GetStoryTrayRequest" ;;
    tokuly.notes.v1.StoryService/ListUserStories) printf '%s\n' "tokuly.notes.v1.ListUserStoriesRequest" ;;
    tokuly.notes.v1.StoryService/MarkStoryViewed) printf '%s\n' "tokuly.notes.v1.MarkStoryViewedRequest" ;;
    tokuly.notes.v1.StoryService/ListStoryViewers) printf '%s\n' "tokuly.notes.v1.ListStoryViewersRequest" ;;
    tokuly.notes.v1.StoryService/ReactToStory) printf '%s\n' "tokuly.notes.v1.ReactToStoryRequest" ;;
    tokuly.notes.v1.StoryService/RemoveStoryReaction) printf '%s\n' "tokuly.notes.v1.RemoveStoryReactionRequest" ;;
    tokuly.notes.v1.StoryService/GetStoryCalendar) printf '%s\n' "tokuly.notes.v1.GetStoryCalendarRequest" ;;
    tokuly.notes.v1.StoryService/ListArchivedStories) printf '%s\n' "tokuly.notes.v1.ListArchivedStoriesRequest" ;;
    tokuly.notes.v1.StoryService/CreateHighlight) printf '%s\n' "tokuly.notes.v1.CreateHighlightRequest" ;;
    tokuly.notes.v1.StoryService/UpdateHighlight) printf '%s\n' "tokuly.notes.v1.UpdateHighlightRequest" ;;
    tokuly.notes.v1.StoryService/DeleteHighlight) printf '%s\n' "tokuly.notes.v1.DeleteHighlightRequest" ;;
    tokuly.notes.v1.StoryService/ReorderHighlights) printf '%s\n' "tokuly.notes.v1.ReorderHighlightsRequest" ;;
    tokuly.notes.v1.StoryService/ListHighlights) printf '%s\n' "tokuly.notes.v1.ListHighlightsRequest" ;;
    tokuly.notes.v1.StoryService/GetHighlight) printf '%s\n' "tokuly.notes.v1.GetHighlightRequest" ;;
    tokuly.notify.v1.InboxService/ListNotifications) printf '%s\n' "tokuly.notify.v1.ListNotificationsRequest" ;;
    tokuly.notify.v1.InboxService/GetUnreadCount) printf '%s\n' "tokuly.notify.v1.GetUnreadCountRequest" ;;
    tokuly.notify.v1.InboxService/MarkRead) printf '%s\n' "tokuly.notify.v1.MarkReadRequest" ;;
    tokuly.notify.v1.InboxService/DeleteNotifications) printf '%s\n' "tokuly.notify.v1.DeleteNotificationsRequest" ;;
    tokuly.notify.v1.InboxService/ClearNotifications) printf '%s\n' "tokuly.notify.v1.ClearNotificationsRequest" ;;
    tokuly.notify.v1.PreferencesService/GetPreferences) printf '%s\n' "tokuly.notify.v1.GetPreferencesRequest" ;;
    tokuly.notify.v1.PreferencesService/UpdatePreferences) printf '%s\n' "tokuly.notify.v1.UpdatePreferencesRequest" ;;
    tokuly.notify.v1.PreferencesService/PausePush) printf '%s\n' "tokuly.notify.v1.PausePushRequest" ;;
    tokuly.notify.v1.PreferencesService/ResumePush) printf '%s\n' "tokuly.notify.v1.ResumePushRequest" ;;
    tokuly.notify.v1.PreferencesService/MuteUser) printf '%s\n' "tokuly.notify.v1.MuteUserRequest" ;;
    tokuly.notify.v1.PreferencesService/UnmuteUser) printf '%s\n' "tokuly.notify.v1.UnmuteUserRequest" ;;
    tokuly.notify.v1.PreferencesService/ListMutedUsers) printf '%s\n' "tokuly.notify.v1.ListMutedUsersRequest" ;;
    tokuly.notify.v1.PushService/GetPushConfig) printf '%s\n' "tokuly.notify.v1.GetPushConfigRequest" ;;
    tokuly.notify.v1.PushService/RegisterDevice) printf '%s\n' "tokuly.notify.v1.RegisterDeviceRequest" ;;
    tokuly.notify.v1.PushService/UnregisterDevice) printf '%s\n' "tokuly.notify.v1.UnregisterDeviceRequest" ;;
    tokuly.notify.v1.PushService/ListDevices) printf '%s\n' "tokuly.notify.v1.ListDevicesRequest" ;;
    tokuly.notify.v1.PushService/SendTestPush) printf '%s\n' "tokuly.notify.v1.SendTestPushRequest" ;;
    tokuly.plans.v1.AnniversaryService/CreateCountdown) printf '%s\n' "tokuly.plans.v1.CreateCountdownRequest" ;;
    tokuly.plans.v1.AnniversaryService/UpdateCountdown) printf '%s\n' "tokuly.plans.v1.UpdateCountdownRequest" ;;
    tokuly.plans.v1.AnniversaryService/DeleteCountdown) printf '%s\n' "tokuly.plans.v1.DeleteCountdownRequest" ;;
    tokuly.plans.v1.AnniversaryService/GetCountdown) printf '%s\n' "tokuly.plans.v1.GetCountdownRequest" ;;
    tokuly.plans.v1.AnniversaryService/ListCountdowns) printf '%s\n' "tokuly.plans.v1.ListCountdownsRequest" ;;
    tokuly.plans.v1.AnniversaryService/StartFriendshipCounter) printf '%s\n' "tokuly.plans.v1.StartFriendshipCounterRequest" ;;
    tokuly.plans.v1.AnniversaryService/InviteCouple) printf '%s\n' "tokuly.plans.v1.InviteCoupleRequest" ;;
    tokuly.plans.v1.AnniversaryService/RespondCoupleInvite) printf '%s\n' "tokuly.plans.v1.RespondCoupleInviteRequest" ;;
    tokuly.plans.v1.AnniversaryService/UpdateAnniversary) printf '%s\n' "tokuly.plans.v1.UpdateAnniversaryRequest" ;;
    tokuly.plans.v1.AnniversaryService/EndAnniversary) printf '%s\n' "tokuly.plans.v1.EndAnniversaryRequest" ;;
    tokuly.plans.v1.AnniversaryService/ListAnniversaries) printf '%s\n' "tokuly.plans.v1.ListAnniversariesRequest" ;;
    tokuly.plans.v1.AnniversaryService/ListBirthdays) printf '%s\n' "tokuly.plans.v1.ListBirthdaysRequest" ;;
    tokuly.plans.v1.AnniversaryService/GetPlansSettings) printf '%s\n' "tokuly.plans.v1.GetPlansSettingsRequest" ;;
    tokuly.plans.v1.AnniversaryService/UpdatePlansSettings) printf '%s\n' "tokuly.plans.v1.UpdatePlansSettingsRequest" ;;
    tokuly.plans.v1.CalendarService/GetCalendar) printf '%s\n' "tokuly.plans.v1.GetCalendarRequest" ;;
    tokuly.plans.v1.FreeService/SetFreeStatus) printf '%s\n' "tokuly.plans.v1.SetFreeStatusRequest" ;;
    tokuly.plans.v1.FreeService/ClearFreeStatus) printf '%s\n' "tokuly.plans.v1.ClearFreeStatusRequest" ;;
    tokuly.plans.v1.FreeService/GetFreeStatus) printf '%s\n' "tokuly.plans.v1.GetFreeStatusRequest" ;;
    tokuly.plans.v1.FreeService/ListFreeFriends) printf '%s\n' "tokuly.plans.v1.ListFreeFriendsRequest" ;;
    tokuly.plans.v1.FreeService/AnswerFreeStatus) printf '%s\n' "tokuly.plans.v1.AnswerFreeStatusRequest" ;;
    tokuly.plans.v1.FreeService/ListFreeAnswers) printf '%s\n' "tokuly.plans.v1.ListFreeAnswersRequest" ;;
    tokuly.plans.v1.FreeService/SetFreeAlert) printf '%s\n' "tokuly.plans.v1.SetFreeAlertRequest" ;;
    tokuly.plans.v1.FreeService/ListFreeAlerts) printf '%s\n' "tokuly.plans.v1.ListFreeAlertsRequest" ;;
    tokuly.plans.v1.PlanService/CreatePlan) printf '%s\n' "tokuly.plans.v1.CreatePlanRequest" ;;
    tokuly.plans.v1.PlanService/GetPlan) printf '%s\n' "tokuly.plans.v1.GetPlanRequest" ;;
    tokuly.plans.v1.PlanService/UpdatePlan) printf '%s\n' "tokuly.plans.v1.UpdatePlanRequest" ;;
    tokuly.plans.v1.PlanService/CancelPlan) printf '%s\n' "tokuly.plans.v1.CancelPlanRequest" ;;
    tokuly.plans.v1.PlanService/ListPlans) printf '%s\n' "tokuly.plans.v1.ListPlansRequest" ;;
    tokuly.plans.v1.PlanService/InviteToPlan) printf '%s\n' "tokuly.plans.v1.InviteToPlanRequest" ;;
    tokuly.plans.v1.PlanService/RemovePlanParticipant) printf '%s\n' "tokuly.plans.v1.RemovePlanParticipantRequest" ;;
    tokuly.plans.v1.PlanService/LeavePlan) printf '%s\n' "tokuly.plans.v1.LeavePlanRequest" ;;
    tokuly.plans.v1.PlanService/SetPlanRole) printf '%s\n' "tokuly.plans.v1.SetPlanRoleRequest" ;;
    tokuly.plans.v1.PlanService/RespondToPlan) printf '%s\n' "tokuly.plans.v1.RespondToPlanRequest" ;;
    tokuly.plans.v1.PlanService/AddChecklistItem) printf '%s\n' "tokuly.plans.v1.AddChecklistItemRequest" ;;
    tokuly.plans.v1.PlanService/UpdateChecklistItem) printf '%s\n' "tokuly.plans.v1.UpdateChecklistItemRequest" ;;
    tokuly.plans.v1.PlanService/RemoveChecklistItem) printf '%s\n' "tokuly.plans.v1.RemoveChecklistItemRequest" ;;
    tokuly.plans.v1.PlanService/AddExpense) printf '%s\n' "tokuly.plans.v1.AddExpenseRequest" ;;
    tokuly.plans.v1.PlanService/UpdateExpense) printf '%s\n' "tokuly.plans.v1.UpdateExpenseRequest" ;;
    tokuly.plans.v1.PlanService/RemoveExpense) printf '%s\n' "tokuly.plans.v1.RemoveExpenseRequest" ;;
    tokuly.plans.v1.PlanService/ListExpenses) printf '%s\n' "tokuly.plans.v1.ListExpensesRequest" ;;
    tokuly.plans.v1.PlanService/GetSplit) printf '%s\n' "tokuly.plans.v1.GetSplitRequest" ;;
    tokuly.plans.v1.PlanService/SettleTransfer) printf '%s\n' "tokuly.plans.v1.SettleTransferRequest" ;;
    tokuly.plans.v1.PlanService/RemoveSettlement) printf '%s\n' "tokuly.plans.v1.RemoveSettlementRequest" ;;
    tokuly.plans.v1.PollService/CreatePoll) printf '%s\n' "tokuly.plans.v1.CreatePollRequest" ;;
    tokuly.plans.v1.PollService/GetPoll) printf '%s\n' "tokuly.plans.v1.GetPollRequest" ;;
    tokuly.plans.v1.PollService/UpdatePoll) printf '%s\n' "tokuly.plans.v1.UpdatePollRequest" ;;
    tokuly.plans.v1.PollService/ListPolls) printf '%s\n' "tokuly.plans.v1.ListPollsRequest" ;;
    tokuly.plans.v1.PollService/InviteToPoll) printf '%s\n' "tokuly.plans.v1.InviteToPollRequest" ;;
    tokuly.plans.v1.PollService/AnswerPoll) printf '%s\n' "tokuly.plans.v1.AnswerPollRequest" ;;
    tokuly.plans.v1.PollService/ClosePoll) printf '%s\n' "tokuly.plans.v1.ClosePollRequest" ;;
    tokuly.plans.v1.PollService/ReopenPoll) printf '%s\n' "tokuly.plans.v1.ReopenPollRequest" ;;
    tokuly.plans.v1.PollService/FinalizePoll) printf '%s\n' "tokuly.plans.v1.FinalizePollRequest" ;;
    tokuly.plans.v1.PollService/DeletePoll) printf '%s\n' "tokuly.plans.v1.DeletePollRequest" ;;
    tokuly.plans.v1.PollService/LeavePoll) printf '%s\n' "tokuly.plans.v1.LeavePollRequest" ;;
    tokuly.plans.v1.PollService/RemovePollParticipant) printf '%s\n' "tokuly.plans.v1.RemovePollParticipantRequest" ;;
    tokuly.plans.v1.PollService/RemindPollParticipants) printf '%s\n' "tokuly.plans.v1.RemindPollParticipantsRequest" ;;
    tokuly.quest.v1.BadgeService/ListBadgeCatalog) printf '%s\n' "tokuly.quest.v1.ListBadgeCatalogRequest" ;;
    tokuly.quest.v1.BadgeService/GetBadge) printf '%s\n' "tokuly.quest.v1.GetBadgeRequest" ;;
    tokuly.quest.v1.BadgeService/ListUserBadges) printf '%s\n' "tokuly.quest.v1.ListUserBadgesRequest" ;;
    tokuly.quest.v1.BadgeService/SetShowcase) printf '%s\n' "tokuly.quest.v1.SetShowcaseRequest" ;;
    tokuly.quest.v1.BadgeService/SetTitle) printf '%s\n' "tokuly.quest.v1.SetTitleRequest" ;;
    tokuly.quest.v1.LeaderboardService/ListLeaderboards) printf '%s\n' "tokuly.quest.v1.ListLeaderboardsRequest" ;;
    tokuly.quest.v1.LeaderboardService/GetLeaderboard) printf '%s\n' "tokuly.quest.v1.GetLeaderboardRequest" ;;
    tokuly.quest.v1.LeaderboardService/GetSeason) printf '%s\n' "tokuly.quest.v1.GetSeasonRequest" ;;
    tokuly.quest.v1.LeaderboardService/ListSeasonResults) printf '%s\n' "tokuly.quest.v1.ListSeasonResultsRequest" ;;
    tokuly.quest.v1.MissionService/ListMissions) printf '%s\n' "tokuly.quest.v1.ListMissionsRequest" ;;
    tokuly.quest.v1.MissionService/ClaimMission) printf '%s\n' "tokuly.quest.v1.ClaimMissionRequest" ;;
    tokuly.quest.v1.MissionService/RerollMission) printf '%s\n' "tokuly.quest.v1.RerollMissionRequest" ;;
    tokuly.quest.v1.QuestAdminService/AwardBadge) printf '%s\n' "tokuly.quest.v1.AwardBadgeRequest" ;;
    tokuly.quest.v1.QuestAdminService/RevokeBadge) printf '%s\n' "tokuly.quest.v1.RevokeBadgeRequest" ;;
    tokuly.quest.v1.QuestAdminService/ListBadgeActions) printf '%s\n' "tokuly.quest.v1.ListBadgeActionsRequest" ;;
    tokuly.quest.v1.QuestService/GetProgress) printf '%s\n' "tokuly.quest.v1.GetProgressRequest" ;;
    tokuly.quest.v1.QuestService/ListXpHistory) printf '%s\n' "tokuly.quest.v1.ListXpHistoryRequest" ;;
    tokuly.quest.v1.QuestService/ListEarningRules) printf '%s\n' "tokuly.quest.v1.ListEarningRulesRequest" ;;
    tokuly.quest.v1.QuestService/GetProfile) printf '%s\n' "tokuly.quest.v1.GetProfileRequest" ;;
    tokuly.quest.v1.QuestService/GetPreferences) printf '%s\n' "tokuly.quest.v1.GetPreferencesRequest" ;;
    tokuly.quest.v1.QuestService/UpdatePreferences) printf '%s\n' "tokuly.quest.v1.UpdatePreferencesRequest" ;;
    tokuly.quest.v1.StreakService/ListStreaks) printf '%s\n' "tokuly.quest.v1.ListStreaksRequest" ;;
    tokuly.quest.v1.StreakService/GetStreak) printf '%s\n' "tokuly.quest.v1.GetStreakRequest" ;;
    tokuly.quest.v1.StreakService/RestoreStreak) printf '%s\n' "tokuly.quest.v1.RestoreStreakRequest" ;;
    tokuly.realtime.v1.RealtimeService/GetEndpoints) printf '%s\n' "tokuly.realtime.v1.GetEndpointsRequest" ;;
    tokuly.school.v1.AssignmentService/ListAssignments) printf '%s\n' "tokuly.school.v1.ListAssignmentsRequest" ;;
    tokuly.school.v1.AssignmentService/CreateAssignment) printf '%s\n' "tokuly.school.v1.CreateAssignmentRequest" ;;
    tokuly.school.v1.AssignmentService/UpdateAssignment) printf '%s\n' "tokuly.school.v1.UpdateAssignmentRequest" ;;
    tokuly.school.v1.AssignmentService/DeleteAssignment) printf '%s\n' "tokuly.school.v1.DeleteAssignmentRequest" ;;
    tokuly.school.v1.ExamService/ListExams) printf '%s\n' "tokuly.school.v1.ListExamsRequest" ;;
    tokuly.school.v1.ExamService/GetExam) printf '%s\n' "tokuly.school.v1.GetExamRequest" ;;
    tokuly.school.v1.ExamService/CreateExam) printf '%s\n' "tokuly.school.v1.CreateExamRequest" ;;
    tokuly.school.v1.ExamService/UpdateExam) printf '%s\n' "tokuly.school.v1.UpdateExamRequest" ;;
    tokuly.school.v1.ExamService/DeleteExam) printf '%s\n' "tokuly.school.v1.DeleteExamRequest" ;;
    tokuly.school.v1.ExamService/PutExamSubject) printf '%s\n' "tokuly.school.v1.PutExamSubjectRequest" ;;
    tokuly.school.v1.ExamService/DeleteExamSubject) printf '%s\n' "tokuly.school.v1.DeleteExamSubjectRequest" ;;
    tokuly.school.v1.ExamService/SetExamResult) printf '%s\n' "tokuly.school.v1.SetExamResultRequest" ;;
    tokuly.school.v1.SchoolService/GetSchoolSettings) printf '%s\n' "tokuly.school.v1.GetSchoolSettingsRequest" ;;
    tokuly.school.v1.SchoolService/UpdateSchoolSettings) printf '%s\n' "tokuly.school.v1.UpdateSchoolSettingsRequest" ;;
    tokuly.school.v1.StudyRoomService/CreateStudyRoom) printf '%s\n' "tokuly.school.v1.CreateStudyRoomRequest" ;;
    tokuly.school.v1.StudyRoomService/GetStudyRoom) printf '%s\n' "tokuly.school.v1.GetStudyRoomRequest" ;;
    tokuly.school.v1.StudyRoomService/UpdateStudyRoom) printf '%s\n' "tokuly.school.v1.UpdateStudyRoomRequest" ;;
    tokuly.school.v1.StudyRoomService/CloseStudyRoom) printf '%s\n' "tokuly.school.v1.CloseStudyRoomRequest" ;;
    tokuly.school.v1.StudyRoomService/ListStudyRooms) printf '%s\n' "tokuly.school.v1.ListStudyRoomsRequest" ;;
    tokuly.school.v1.StudyRoomService/JoinStudyRoom) printf '%s\n' "tokuly.school.v1.JoinStudyRoomRequest" ;;
    tokuly.school.v1.StudyRoomService/LeaveStudyRoom) printf '%s\n' "tokuly.school.v1.LeaveStudyRoomRequest" ;;
    tokuly.school.v1.StudyRoomService/SetStudyRoomSubject) printf '%s\n' "tokuly.school.v1.SetStudyRoomSubjectRequest" ;;
    tokuly.school.v1.StudyRoomService/ControlStudyRoomTimer) printf '%s\n' "tokuly.school.v1.ControlStudyRoomTimerRequest" ;;
    tokuly.school.v1.StudyRoomService/SendStudyRoomReaction) printf '%s\n' "tokuly.school.v1.SendStudyRoomReactionRequest" ;;
    tokuly.school.v1.StudyRoomService/InviteToStudyRoom) printf '%s\n' "tokuly.school.v1.InviteToStudyRoomRequest" ;;
    tokuly.school.v1.StudyRoomService/UninviteFromStudyRoom) printf '%s\n' "tokuly.school.v1.UninviteFromStudyRoomRequest" ;;
    tokuly.school.v1.StudyRoomService/RemoveStudyRoomMember) printf '%s\n' "tokuly.school.v1.RemoveStudyRoomMemberRequest" ;;
    tokuly.school.v1.StudyService/StartStudySession) printf '%s\n' "tokuly.school.v1.StartStudySessionRequest" ;;
    tokuly.school.v1.StudyService/PauseStudySession) printf '%s\n' "tokuly.school.v1.PauseStudySessionRequest" ;;
    tokuly.school.v1.StudyService/ResumeStudySession) printf '%s\n' "tokuly.school.v1.ResumeStudySessionRequest" ;;
    tokuly.school.v1.StudyService/StopStudySession) printf '%s\n' "tokuly.school.v1.StopStudySessionRequest" ;;
    tokuly.school.v1.StudyService/HeartbeatStudySession) printf '%s\n' "tokuly.school.v1.HeartbeatStudySessionRequest" ;;
    tokuly.school.v1.StudyService/SkipStudyPhase) printf '%s\n' "tokuly.school.v1.SkipStudyPhaseRequest" ;;
    tokuly.school.v1.StudyService/GetCurrentStudySession) printf '%s\n' "tokuly.school.v1.GetCurrentStudySessionRequest" ;;
    tokuly.school.v1.StudyService/LogStudySession) printf '%s\n' "tokuly.school.v1.LogStudySessionRequest" ;;
    tokuly.school.v1.StudyService/UpdateStudySession) printf '%s\n' "tokuly.school.v1.UpdateStudySessionRequest" ;;
    tokuly.school.v1.StudyService/DeleteStudySession) printf '%s\n' "tokuly.school.v1.DeleteStudySessionRequest" ;;
    tokuly.school.v1.StudyService/ListStudySessions) printf '%s\n' "tokuly.school.v1.ListStudySessionsRequest" ;;
    tokuly.school.v1.StudyService/GetStudySummary) printf '%s\n' "tokuly.school.v1.GetStudySummaryRequest" ;;
    tokuly.school.v1.StudyService/GetStudyProgress) printf '%s\n' "tokuly.school.v1.GetStudyProgressRequest" ;;
    tokuly.school.v1.StudyService/GetStudyHeatmap) printf '%s\n' "tokuly.school.v1.GetStudyHeatmapRequest" ;;
    tokuly.school.v1.StudyService/ListStudyingFriends) printf '%s\n' "tokuly.school.v1.ListStudyingFriendsRequest" ;;
    tokuly.school.v1.StudyService/GetStudyRanking) printf '%s\n' "tokuly.school.v1.GetStudyRankingRequest" ;;
    tokuly.school.v1.StudyService/CheerStudy) printf '%s\n' "tokuly.school.v1.CheerStudyRequest" ;;
    tokuly.school.v1.StudyService/ListStudyCheers) printf '%s\n' "tokuly.school.v1.ListStudyCheersRequest" ;;
    tokuly.school.v1.TimetableService/ListLayoutPresets) printf '%s\n' "tokuly.school.v1.ListLayoutPresetsRequest" ;;
    tokuly.school.v1.TimetableService/ListSubjects) printf '%s\n' "tokuly.school.v1.ListSubjectsRequest" ;;
    tokuly.school.v1.TimetableService/CreateSubject) printf '%s\n' "tokuly.school.v1.CreateSubjectRequest" ;;
    tokuly.school.v1.TimetableService/UpdateSubject) printf '%s\n' "tokuly.school.v1.UpdateSubjectRequest" ;;
    tokuly.school.v1.TimetableService/DeleteSubject) printf '%s\n' "tokuly.school.v1.DeleteSubjectRequest" ;;
    tokuly.school.v1.TimetableService/ListTerms) printf '%s\n' "tokuly.school.v1.ListTermsRequest" ;;
    tokuly.school.v1.TimetableService/GetTerm) printf '%s\n' "tokuly.school.v1.GetTermRequest" ;;
    tokuly.school.v1.TimetableService/CreateTerm) printf '%s\n' "tokuly.school.v1.CreateTermRequest" ;;
    tokuly.school.v1.TimetableService/UpdateTerm) printf '%s\n' "tokuly.school.v1.UpdateTermRequest" ;;
    tokuly.school.v1.TimetableService/DeleteTerm) printf '%s\n' "tokuly.school.v1.DeleteTermRequest" ;;
    tokuly.school.v1.TimetableService/PutTimetableEntries) printf '%s\n' "tokuly.school.v1.PutTimetableEntriesRequest" ;;
    tokuly.school.v1.TimetableService/DeleteTimetableEntries) printf '%s\n' "tokuly.school.v1.DeleteTimetableEntriesRequest" ;;
    tokuly.school.v1.TimetableService/CreateTimetableChange) printf '%s\n' "tokuly.school.v1.CreateTimetableChangeRequest" ;;
    tokuly.school.v1.TimetableService/DeleteTimetableChange) printf '%s\n' "tokuly.school.v1.DeleteTimetableChangeRequest" ;;
    tokuly.school.v1.TimetableService/CreateDayOverride) printf '%s\n' "tokuly.school.v1.CreateDayOverrideRequest" ;;
    tokuly.school.v1.TimetableService/DeleteDayOverride) printf '%s\n' "tokuly.school.v1.DeleteDayOverrideRequest" ;;
    tokuly.school.v1.TimetableService/GetDay) printf '%s\n' "tokuly.school.v1.GetDayRequest" ;;
    tokuly.school.v1.TimetableService/ListDays) printf '%s\n' "tokuly.school.v1.ListDaysRequest" ;;
    tokuly.school.v1.TimetableService/GetNow) printf '%s\n' "tokuly.school.v1.GetNowRequest" ;;
    tokuly.school.v1.TimetableService/ListFriendTimetables) printf '%s\n' "tokuly.school.v1.ListFriendTimetablesRequest" ;;
    tokuly.school.v1.TimetableService/GetFriendTimetable) printf '%s\n' "tokuly.school.v1.GetFriendTimetableRequest" ;;
    tokuly.school.v1.TimetableService/CopyFriendTimetable) printf '%s\n' "tokuly.school.v1.CopyFriendTimetableRequest" ;;
    tokuly.school.v1.TimetableService/FindCommonFreePeriods) printf '%s\n' "tokuly.school.v1.FindCommonFreePeriodsRequest" ;;
    tokuly.search.v1.SearchAdminService/GetIndexStats) printf '%s\n' "tokuly.search.v1.GetIndexStatsRequest" ;;
    tokuly.search.v1.SearchAdminService/Reindex) printf '%s\n' "tokuly.search.v1.ReindexRequest" ;;
    tokuly.search.v1.SearchAdminService/DeleteDocument) printf '%s\n' "tokuly.search.v1.DeleteDocumentRequest" ;;
    tokuly.search.v1.SearchAdminService/ListBlockedTerms) printf '%s\n' "tokuly.search.v1.ListBlockedTermsRequest" ;;
    tokuly.search.v1.SearchAdminService/AddBlockedTerm) printf '%s\n' "tokuly.search.v1.AddBlockedTermRequest" ;;
    tokuly.search.v1.SearchAdminService/RemoveBlockedTerm) printf '%s\n' "tokuly.search.v1.RemoveBlockedTermRequest" ;;
    tokuly.search.v1.SearchAdminService/ListSynonymGroups) printf '%s\n' "tokuly.search.v1.ListSynonymGroupsRequest" ;;
    tokuly.search.v1.SearchAdminService/SaveSynonymGroup) printf '%s\n' "tokuly.search.v1.SaveSynonymGroupRequest" ;;
    tokuly.search.v1.SearchAdminService/DeleteSynonymGroup) printf '%s\n' "tokuly.search.v1.DeleteSynonymGroupRequest" ;;
    tokuly.search.v1.SearchService/Search) printf '%s\n' "tokuly.search.v1.SearchRequest" ;;
    tokuly.search.v1.SearchService/Suggest) printf '%s\n' "tokuly.search.v1.SuggestRequest" ;;
    tokuly.search.v1.SearchService/GetTrending) printf '%s\n' "tokuly.search.v1.GetTrendingRequest" ;;
    tokuly.search.v1.SearchService/ListRecentSearches) printf '%s\n' "tokuly.search.v1.ListRecentSearchesRequest" ;;
    tokuly.search.v1.SearchService/DeleteRecentSearch) printf '%s\n' "tokuly.search.v1.DeleteRecentSearchRequest" ;;
    tokuly.search.v1.SearchService/ClearRecentSearches) printf '%s\n' "tokuly.search.v1.ClearRecentSearchesRequest" ;;
    tokuly.search.v1.SearchService/SetHistoryPaused) printf '%s\n' "tokuly.search.v1.SetHistoryPausedRequest" ;;
    tokuly.shorts.v1.ShortAnalyticsService/GetShortAnalytics) printf '%s\n' "tokuly.shorts.v1.GetShortAnalyticsRequest" ;;
    tokuly.shorts.v1.ShortAnalyticsService/GetChannelShortsAnalytics) printf '%s\n' "tokuly.shorts.v1.GetChannelShortsAnalyticsRequest" ;;
    tokuly.shorts.v1.ShortDiscoveryService/ListChannelShorts) printf '%s\n' "tokuly.shorts.v1.ListChannelShortsRequest" ;;
    tokuly.shorts.v1.ShortDiscoveryService/ListUserShorts) printf '%s\n' "tokuly.shorts.v1.ListUserShortsRequest" ;;
    tokuly.shorts.v1.ShortDiscoveryService/GetHashtag) printf '%s\n' "tokuly.shorts.v1.GetHashtagRequest" ;;
    tokuly.shorts.v1.ShortDiscoveryService/ListHashtagShorts) printf '%s\n' "tokuly.shorts.v1.ListHashtagShortsRequest" ;;
    tokuly.shorts.v1.ShortDiscoveryService/ListTrendingHashtags) printf '%s\n' "tokuly.shorts.v1.ListTrendingHashtagsRequest" ;;
    tokuly.shorts.v1.ShortDiscoveryService/SuggestHashtags) printf '%s\n' "tokuly.shorts.v1.SuggestHashtagsRequest" ;;
    tokuly.shorts.v1.ShortDiscoveryService/GetSound) printf '%s\n' "tokuly.shorts.v1.GetSoundRequest" ;;
    tokuly.shorts.v1.ShortDiscoveryService/ListSoundShorts) printf '%s\n' "tokuly.shorts.v1.ListSoundShortsRequest" ;;
    tokuly.shorts.v1.ShortDiscoveryService/SuggestSounds) printf '%s\n' "tokuly.shorts.v1.SuggestSoundsRequest" ;;
    tokuly.shorts.v1.ShortFeedService/GetForYouFeed) printf '%s\n' "tokuly.shorts.v1.GetForYouFeedRequest" ;;
    tokuly.shorts.v1.ShortFeedService/GetFollowingFeed) printf '%s\n' "tokuly.shorts.v1.GetFollowingFeedRequest" ;;
    tokuly.shorts.v1.ShortFeedService/GetFriendsFeed) printf '%s\n' "tokuly.shorts.v1.GetFriendsFeedRequest" ;;
    tokuly.shorts.v1.ShortFeedService/ReportPlayback) printf '%s\n' "tokuly.shorts.v1.ReportPlaybackRequest" ;;
    tokuly.shorts.v1.ShortFeedService/MarkNotInterested) printf '%s\n' "tokuly.shorts.v1.MarkNotInterestedRequest" ;;
    tokuly.shorts.v1.ShortFeedService/UndoNotInterested) printf '%s\n' "tokuly.shorts.v1.UndoNotInterestedRequest" ;;
    tokuly.shorts.v1.ShortService/CreateShort) printf '%s\n' "tokuly.shorts.v1.CreateShortRequest" ;;
    tokuly.shorts.v1.ShortService/UpdateShort) printf '%s\n' "tokuly.shorts.v1.UpdateShortRequest" ;;
    tokuly.shorts.v1.ShortService/DeleteShort) printf '%s\n' "tokuly.shorts.v1.DeleteShortRequest" ;;
    tokuly.shorts.v1.ShortService/GetShort) printf '%s\n' "tokuly.shorts.v1.GetShortRequest" ;;
    tokuly.shorts.v1.ShortService/BatchGetShorts) printf '%s\n' "tokuly.shorts.v1.BatchGetShortsRequest" ;;
    tokuly.shorts.v1.ShortService/ListMyShorts) printf '%s\n' "tokuly.shorts.v1.ListMyShortsRequest" ;;
    tokuly.shorts.v1.ShortService/PinShort) printf '%s\n' "tokuly.shorts.v1.PinShortRequest" ;;
    tokuly.shorts.v1.ShortService/UnpinShort) printf '%s\n' "tokuly.shorts.v1.UnpinShortRequest" ;;
    tokuly.shorts.v1.ShortService/SaveShort) printf '%s\n' "tokuly.shorts.v1.SaveShortRequest" ;;
    tokuly.shorts.v1.ShortService/UnsaveShort) printf '%s\n' "tokuly.shorts.v1.UnsaveShortRequest" ;;
    tokuly.shorts.v1.ShortService/ListSavedShorts) printf '%s\n' "tokuly.shorts.v1.ListSavedShortsRequest" ;;
    tokuly.shorts.v1.ShortService/ListLikedShorts) printf '%s\n' "tokuly.shorts.v1.ListLikedShortsRequest" ;;
    tokuly.shorts.v1.ShortService/ShareShort) printf '%s\n' "tokuly.shorts.v1.ShareShortRequest" ;;
    tokuly.shorts.v1.ShortService/ListRemixes) printf '%s\n' "tokuly.shorts.v1.ListRemixesRequest" ;;
    tokuly.social.v1.CircleService/ListCircles) printf '%s\n' "tokuly.social.v1.ListCirclesRequest" ;;
    tokuly.social.v1.CircleService/GetCircle) printf '%s\n' "tokuly.social.v1.GetCircleRequest" ;;
    tokuly.social.v1.CircleService/CreateCircle) printf '%s\n' "tokuly.social.v1.CreateCircleRequest" ;;
    tokuly.social.v1.CircleService/UpdateCircle) printf '%s\n' "tokuly.social.v1.UpdateCircleRequest" ;;
    tokuly.social.v1.CircleService/DeleteCircle) printf '%s\n' "tokuly.social.v1.DeleteCircleRequest" ;;
    tokuly.social.v1.CircleService/ReorderCircles) printf '%s\n' "tokuly.social.v1.ReorderCirclesRequest" ;;
    tokuly.social.v1.CircleService/AddCircleMembers) printf '%s\n' "tokuly.social.v1.AddCircleMembersRequest" ;;
    tokuly.social.v1.CircleService/RemoveCircleMembers) printf '%s\n' "tokuly.social.v1.RemoveCircleMembersRequest" ;;
    tokuly.social.v1.CircleService/ListCircleMembers) printf '%s\n' "tokuly.social.v1.ListCircleMembersRequest" ;;
    tokuly.social.v1.CircleService/ListCircleCandidates) printf '%s\n' "tokuly.social.v1.ListCircleCandidatesRequest" ;;
    tokuly.social.v1.FollowService/Follow) printf '%s\n' "tokuly.social.v1.FollowRequest" ;;
    tokuly.social.v1.FollowService/Unfollow) printf '%s\n' "tokuly.social.v1.UnfollowRequest" ;;
    tokuly.social.v1.FollowService/RemoveFollower) printf '%s\n' "tokuly.social.v1.RemoveFollowerRequest" ;;
    tokuly.social.v1.FollowService/ListFollowRequests) printf '%s\n' "tokuly.social.v1.ListFollowRequestsRequest" ;;
    tokuly.social.v1.FollowService/RespondFollowRequest) printf '%s\n' "tokuly.social.v1.RespondFollowRequestRequest" ;;
    tokuly.social.v1.FollowService/CancelFollowRequest) printf '%s\n' "tokuly.social.v1.CancelFollowRequestRequest" ;;
    tokuly.social.v1.FollowService/ListFollows) printf '%s\n' "tokuly.social.v1.ListFollowsRequest" ;;
    tokuly.social.v1.FollowService/GetFollowSummary) printf '%s\n' "tokuly.social.v1.GetFollowSummaryRequest" ;;
    tokuly.social.v1.FollowService/UpdateFollowPrefs) printf '%s\n' "tokuly.social.v1.UpdateFollowPrefsRequest" ;;
    tokuly.social.v1.FollowService/GetFollowSettings) printf '%s\n' "tokuly.social.v1.GetFollowSettingsRequest" ;;
    tokuly.social.v1.FollowService/UpdateFollowSettings) printf '%s\n' "tokuly.social.v1.UpdateFollowSettingsRequest" ;;
    tokuly.social.v1.FollowService/ListFollowSuggestions) printf '%s\n' "tokuly.social.v1.ListFollowSuggestionsRequest" ;;
    tokuly.social.v1.FollowService/DismissFollowSuggestion) printf '%s\n' "tokuly.social.v1.DismissFollowSuggestionRequest" ;;
    tokuly.social.v1.FriendService/SendFriendRequest) printf '%s\n' "tokuly.social.v1.SendFriendRequestRequest" ;;
    tokuly.social.v1.FriendService/CancelFriendRequest) printf '%s\n' "tokuly.social.v1.CancelFriendRequestRequest" ;;
    tokuly.social.v1.FriendService/RespondFriendRequest) printf '%s\n' "tokuly.social.v1.RespondFriendRequestRequest" ;;
    tokuly.social.v1.FriendService/ListFriendRequests) printf '%s\n' "tokuly.social.v1.ListFriendRequestsRequest" ;;
    tokuly.social.v1.FriendService/ListFriends) printf '%s\n' "tokuly.social.v1.ListFriendsRequest" ;;
    tokuly.social.v1.FriendService/RemoveFriend) printf '%s\n' "tokuly.social.v1.RemoveFriendRequest" ;;
    tokuly.social.v1.FriendService/GetFriendship) printf '%s\n' "tokuly.social.v1.GetFriendshipRequest" ;;
    tokuly.social.v1.FriendService/UpdateFriendPrefs) printf '%s\n' "tokuly.social.v1.UpdateFriendPrefsRequest" ;;
    tokuly.social.v1.FriendService/ListBestFriends) printf '%s\n' "tokuly.social.v1.ListBestFriendsRequest" ;;
    tokuly.social.v1.FriendService/ListSuggestions) printf '%s\n' "tokuly.social.v1.ListSuggestionsRequest" ;;
    tokuly.social.v1.FriendService/DismissSuggestion) printf '%s\n' "tokuly.social.v1.DismissSuggestionRequest" ;;
    tokuly.social.v1.FriendService/MatchContacts) printf '%s\n' "tokuly.social.v1.MatchContactsRequest" ;;
    tokuly.social.v1.FriendService/BlockUser) printf '%s\n' "tokuly.social.v1.BlockUserRequest" ;;
    tokuly.social.v1.FriendService/UnblockUser) printf '%s\n' "tokuly.social.v1.UnblockUserRequest" ;;
    tokuly.social.v1.FriendService/ListBlockedUsers) printf '%s\n' "tokuly.social.v1.ListBlockedUsersRequest" ;;
    tokuly.social.v1.FriendService/GetMyInvite) printf '%s\n' "tokuly.social.v1.GetMyInviteRequest" ;;
    tokuly.social.v1.FriendService/ResetMyInvite) printf '%s\n' "tokuly.social.v1.ResetMyInviteRequest" ;;
    tokuly.social.v1.FriendService/ResolveInvite) printf '%s\n' "tokuly.social.v1.ResolveInviteRequest" ;;
    tokuly.social.v1.FriendService/ListIntros) printf '%s\n' "tokuly.social.v1.ListIntrosRequest" ;;
    tokuly.social.v1.FriendService/DiscoverNearby) printf '%s\n' "tokuly.social.v1.DiscoverNearbyRequest" ;;
    tokuly.social.v1.InteractionService/Bump) printf '%s\n' "tokuly.social.v1.BumpRequest" ;;
    tokuly.social.v1.InteractionService/ListBumps) printf '%s\n' "tokuly.social.v1.ListBumpsRequest" ;;
    tokuly.social.v1.InteractionService/Buzz) printf '%s\n' "tokuly.social.v1.BuzzRequest" ;;
    tokuly.social.v1.InteractionService/Knock) printf '%s\n' "tokuly.social.v1.KnockRequest" ;;
    tokuly.social.v1.InteractionService/SendMapReaction) printf '%s\n' "tokuly.social.v1.SendMapReactionRequest" ;;
    tokuly.social.v1.InteractionService/ListPendingMapReactions) printf '%s\n' "tokuly.social.v1.ListPendingMapReactionsRequest" ;;
    tokuly.social.v1.InteractionService/AckMapReactions) printf '%s\n' "tokuly.social.v1.AckMapReactionsRequest" ;;
    tokuly.social.v1.InteractionService/RecordMapView) printf '%s\n' "tokuly.social.v1.RecordMapViewRequest" ;;
    tokuly.social.v1.InteractionService/GetMapViews) printf '%s\n' "tokuly.social.v1.GetMapViewsRequest" ;;
    tokuly.spaces.v1.HangoutService/CreateHangout) printf '%s\n' "tokuly.spaces.v1.CreateHangoutRequest" ;;
    tokuly.spaces.v1.HangoutService/UpdateHangout) printf '%s\n' "tokuly.spaces.v1.UpdateHangoutRequest" ;;
    tokuly.spaces.v1.HangoutService/DeleteHangout) printf '%s\n' "tokuly.spaces.v1.DeleteHangoutRequest" ;;
    tokuly.spaces.v1.HangoutService/GetHangout) printf '%s\n' "tokuly.spaces.v1.GetHangoutRequest" ;;
    tokuly.spaces.v1.HangoutService/ListHangouts) printf '%s\n' "tokuly.spaces.v1.ListHangoutsRequest" ;;
    tokuly.spaces.v1.HangoutService/InviteToHangout) printf '%s\n' "tokuly.spaces.v1.InviteToHangoutRequest" ;;
    tokuly.spaces.v1.HangoutService/RespondToHangoutInvite) printf '%s\n' "tokuly.spaces.v1.RespondToHangoutInviteRequest" ;;
    tokuly.spaces.v1.HangoutService/RemoveHangoutMember) printf '%s\n' "tokuly.spaces.v1.RemoveHangoutMemberRequest" ;;
    tokuly.spaces.v1.HangoutService/QuitHangout) printf '%s\n' "tokuly.spaces.v1.QuitHangoutRequest" ;;
    tokuly.spaces.v1.HangoutService/TransferHangout) printf '%s\n' "tokuly.spaces.v1.TransferHangoutRequest" ;;
    tokuly.spaces.v1.HangoutService/SetHangoutMuted) printf '%s\n' "tokuly.spaces.v1.SetHangoutMutedRequest" ;;
    tokuly.spaces.v1.HangoutService/JoinHangout) printf '%s\n' "tokuly.spaces.v1.JoinHangoutRequest" ;;
    tokuly.spaces.v1.HangoutService/LeaveHangout) printf '%s\n' "tokuly.spaces.v1.LeaveHangoutRequest" ;;
    tokuly.spaces.v1.SpaceService/GetSpacesConfig) printf '%s\n' "tokuly.spaces.v1.GetSpacesConfigRequest" ;;
    tokuly.spaces.v1.SpaceService/CreateSpace) printf '%s\n' "tokuly.spaces.v1.CreateSpaceRequest" ;;
    tokuly.spaces.v1.SpaceService/UpdateSpace) printf '%s\n' "tokuly.spaces.v1.UpdateSpaceRequest" ;;
    tokuly.spaces.v1.SpaceService/StartSpace) printf '%s\n' "tokuly.spaces.v1.StartSpaceRequest" ;;
    tokuly.spaces.v1.SpaceService/CancelSpace) printf '%s\n' "tokuly.spaces.v1.CancelSpaceRequest" ;;
    tokuly.spaces.v1.SpaceService/EndSpace) printf '%s\n' "tokuly.spaces.v1.EndSpaceRequest" ;;
    tokuly.spaces.v1.SpaceService/DeleteSpace) printf '%s\n' "tokuly.spaces.v1.DeleteSpaceRequest" ;;
    tokuly.spaces.v1.SpaceService/GetSpace) printf '%s\n' "tokuly.spaces.v1.GetSpaceRequest" ;;
    tokuly.spaces.v1.SpaceService/JoinSpace) printf '%s\n' "tokuly.spaces.v1.JoinSpaceRequest" ;;
    tokuly.spaces.v1.SpaceService/LeaveSpace) printf '%s\n' "tokuly.spaces.v1.LeaveSpaceRequest" ;;
    tokuly.spaces.v1.SpaceService/ListParticipants) printf '%s\n' "tokuly.spaces.v1.ListParticipantsRequest" ;;
    tokuly.spaces.v1.SpaceService/SetHandRaised) printf '%s\n' "tokuly.spaces.v1.SetHandRaisedRequest" ;;
    tokuly.spaces.v1.SpaceService/InviteToStage) printf '%s\n' "tokuly.spaces.v1.InviteToStageRequest" ;;
    tokuly.spaces.v1.SpaceService/RespondToStageInvite) printf '%s\n' "tokuly.spaces.v1.RespondToStageInviteRequest" ;;
    tokuly.spaces.v1.SpaceService/MoveToAudience) printf '%s\n' "tokuly.spaces.v1.MoveToAudienceRequest" ;;
    tokuly.spaces.v1.SpaceService/SetCohost) printf '%s\n' "tokuly.spaces.v1.SetCohostRequest" ;;
    tokuly.spaces.v1.SpaceService/TransferHost) printf '%s\n' "tokuly.spaces.v1.TransferHostRequest" ;;
    tokuly.spaces.v1.SpaceService/MuteSpeaker) printf '%s\n' "tokuly.spaces.v1.MuteSpeakerRequest" ;;
    tokuly.spaces.v1.SpaceService/RemoveParticipant) printf '%s\n' "tokuly.spaces.v1.RemoveParticipantRequest" ;;
    tokuly.spaces.v1.SpaceService/UnbanUser) printf '%s\n' "tokuly.spaces.v1.UnbanUserRequest" ;;
    tokuly.spaces.v1.SpaceService/ListBans) printf '%s\n' "tokuly.spaces.v1.ListBansRequest" ;;
    tokuly.spaces.v1.SpaceService/SendReaction) printf '%s\n' "tokuly.spaces.v1.SendReactionRequest" ;;
    tokuly.spaces.v1.SpaceService/SetPin) printf '%s\n' "tokuly.spaces.v1.SetPinRequest" ;;
    tokuly.spaces.v1.SpaceService/InviteToSpace) printf '%s\n' "tokuly.spaces.v1.InviteToSpaceRequest" ;;
    tokuly.spaces.v1.SpaceService/RevokeSpaceInvite) printf '%s\n' "tokuly.spaces.v1.RevokeSpaceInviteRequest" ;;
    tokuly.spaces.v1.SpaceService/ListSpaceInvites) printf '%s\n' "tokuly.spaces.v1.ListSpaceInvitesRequest" ;;
    tokuly.spaces.v1.SpaceService/SetReminder) printf '%s\n' "tokuly.spaces.v1.SetReminderRequest" ;;
    tokuly.spaces.v1.SpaceService/ListLiveSpaces) printf '%s\n' "tokuly.spaces.v1.ListLiveSpacesRequest" ;;
    tokuly.spaces.v1.SpaceService/ListUpcomingSpaces) printf '%s\n' "tokuly.spaces.v1.ListUpcomingSpacesRequest" ;;
    tokuly.spaces.v1.SpaceService/ListMySpaces) printf '%s\n' "tokuly.spaces.v1.ListMySpacesRequest" ;;
    tokuly.spaces.v1.SpaceService/ListPopularTags) printf '%s\n' "tokuly.spaces.v1.ListPopularTagsRequest" ;;
    tokuly.spaces.v1.SpaceService/ListFriendsInRooms) printf '%s\n' "tokuly.spaces.v1.ListFriendsInRoomsRequest" ;;
    tokuly.stamp.v1.StampLibraryService/GetLibrary) printf '%s\n' "tokuly.stamp.v1.GetLibraryRequest" ;;
    tokuly.stamp.v1.StampLibraryService/ListInstalledPacks) printf '%s\n' "tokuly.stamp.v1.ListInstalledPacksRequest" ;;
    tokuly.stamp.v1.StampLibraryService/InstallPack) printf '%s\n' "tokuly.stamp.v1.InstallPackRequest" ;;
    tokuly.stamp.v1.StampLibraryService/UninstallPack) printf '%s\n' "tokuly.stamp.v1.UninstallPackRequest" ;;
    tokuly.stamp.v1.StampLibraryService/ReorderInstalledPacks) printf '%s\n' "tokuly.stamp.v1.ReorderInstalledPacksRequest" ;;
    tokuly.stamp.v1.StampLibraryService/PurchasePack) printf '%s\n' "tokuly.stamp.v1.PurchasePackRequest" ;;
    tokuly.stamp.v1.StampLibraryService/ListPurchasedPacks) printf '%s\n' "tokuly.stamp.v1.ListPurchasedPacksRequest" ;;
    tokuly.stamp.v1.StampLibraryService/ListFavoriteStamps) printf '%s\n' "tokuly.stamp.v1.ListFavoriteStampsRequest" ;;
    tokuly.stamp.v1.StampLibraryService/FavoriteStamp) printf '%s\n' "tokuly.stamp.v1.FavoriteStampRequest" ;;
    tokuly.stamp.v1.StampLibraryService/UnfavoriteStamp) printf '%s\n' "tokuly.stamp.v1.UnfavoriteStampRequest" ;;
    tokuly.stamp.v1.StampLibraryService/ListRecentStamps) printf '%s\n' "tokuly.stamp.v1.ListRecentStampsRequest" ;;
    tokuly.stamp.v1.StampLibraryService/ClearRecentStamps) printf '%s\n' "tokuly.stamp.v1.ClearRecentStampsRequest" ;;
    tokuly.stamp.v1.StampLibraryService/SaveStamp) printf '%s\n' "tokuly.stamp.v1.SaveStampRequest" ;;
    tokuly.stamp.v1.StampLibraryService/CutOutSubject) printf '%s\n' "tokuly.stamp.v1.CutOutSubjectRequest" ;;
    tokuly.stamp.v1.StampLibraryService/CreatePersonalStamp) printf '%s\n' "tokuly.stamp.v1.CreatePersonalStampRequest" ;;
    tokuly.stamp.v1.StampLibraryService/ListPersonalStamps) printf '%s\n' "tokuly.stamp.v1.ListPersonalStampsRequest" ;;
    tokuly.stamp.v1.StampLibraryService/UpdatePersonalStamp) printf '%s\n' "tokuly.stamp.v1.UpdatePersonalStampRequest" ;;
    tokuly.stamp.v1.StampLibraryService/DeletePersonalStamp) printf '%s\n' "tokuly.stamp.v1.DeletePersonalStampRequest" ;;
    tokuly.stamp.v1.StampLibraryService/ReorderPersonalStamps) printf '%s\n' "tokuly.stamp.v1.ReorderPersonalStampsRequest" ;;
    tokuly.stamp.v1.StampLibraryService/SearchLibraryStamps) printf '%s\n' "tokuly.stamp.v1.SearchLibraryStampsRequest" ;;
    tokuly.stamp.v1.StampLibraryService/ListUsageLog) printf '%s\n' "tokuly.stamp.v1.ListUsageLogRequest" ;;
    tokuly.stamp.v1.StampReviewService/ListReviewQueue) printf '%s\n' "tokuly.stamp.v1.ListReviewQueueRequest" ;;
    tokuly.stamp.v1.StampReviewService/ApprovePack) printf '%s\n' "tokuly.stamp.v1.ApprovePackRequest" ;;
    tokuly.stamp.v1.StampReviewService/RejectPack) printf '%s\n' "tokuly.stamp.v1.RejectPackRequest" ;;
    tokuly.stamp.v1.StampReviewService/SetCreatorTrusted) printf '%s\n' "tokuly.stamp.v1.SetCreatorTrustedRequest" ;;
    tokuly.stamp.v1.StampReviewService/GetCreatorTrusted) printf '%s\n' "tokuly.stamp.v1.GetCreatorTrustedRequest" ;;
    tokuly.stamp.v1.StampReviewService/SetPackFeatured) printf '%s\n' "tokuly.stamp.v1.SetPackFeaturedRequest" ;;
    tokuly.stamp.v1.StampStoreService/GetStoreHome) printf '%s\n' "tokuly.stamp.v1.GetStoreHomeRequest" ;;
    tokuly.stamp.v1.StampStoreService/ListStorePacks) printf '%s\n' "tokuly.stamp.v1.ListStorePacksRequest" ;;
    tokuly.stamp.v1.StampStoreService/SearchPacks) printf '%s\n' "tokuly.stamp.v1.SearchPacksRequest" ;;
    tokuly.stamp.v1.StampStoreService/ListPopularTags) printf '%s\n' "tokuly.stamp.v1.ListPopularTagsRequest" ;;
    tokuly.stamp.v1.StampStoreService/ListCreatorPacks) printf '%s\n' "tokuly.stamp.v1.ListCreatorPacksRequest" ;;
    tokuly.stamp.v1.StampStoreService/GetPack) printf '%s\n' "tokuly.stamp.v1.GetPackRequest" ;;
    tokuly.stamp.v1.StampStoreService/GetStamp) printf '%s\n' "tokuly.stamp.v1.GetStampRequest" ;;
    tokuly.stamp.v1.StampStudioService/GetCreatorProfile) printf '%s\n' "tokuly.stamp.v1.GetCreatorProfileRequest" ;;
    tokuly.stamp.v1.StampStudioService/ListMyPacks) printf '%s\n' "tokuly.stamp.v1.ListMyPacksRequest" ;;
    tokuly.stamp.v1.StampStudioService/CreatePack) printf '%s\n' "tokuly.stamp.v1.CreatePackRequest" ;;
    tokuly.stamp.v1.StampStudioService/UpdatePack) printf '%s\n' "tokuly.stamp.v1.UpdatePackRequest" ;;
    tokuly.stamp.v1.StampStudioService/DeletePack) printf '%s\n' "tokuly.stamp.v1.DeletePackRequest" ;;
    tokuly.stamp.v1.StampStudioService/AddStamps) printf '%s\n' "tokuly.stamp.v1.AddStampsRequest" ;;
    tokuly.stamp.v1.StampStudioService/UpdateStamp) printf '%s\n' "tokuly.stamp.v1.UpdateStampRequest" ;;
    tokuly.stamp.v1.StampStudioService/RemoveStamp) printf '%s\n' "tokuly.stamp.v1.RemoveStampRequest" ;;
    tokuly.stamp.v1.StampStudioService/ReorderStamps) printf '%s\n' "tokuly.stamp.v1.ReorderStampsRequest" ;;
    tokuly.stamp.v1.StampStudioService/SubmitPack) printf '%s\n' "tokuly.stamp.v1.SubmitPackRequest" ;;
    tokuly.stamp.v1.StampStudioService/UnpublishPack) printf '%s\n' "tokuly.stamp.v1.UnpublishPackRequest" ;;
    tokuly.stamp.v1.StampStudioService/GetPackStats) printf '%s\n' "tokuly.stamp.v1.GetPackStatsRequest" ;;
    tokuly.video.v1.ChannelService/CreateChannel) printf '%s\n' "tokuly.video.v1.CreateChannelRequest" ;;
    tokuly.video.v1.ChannelService/UpdateChannel) printf '%s\n' "tokuly.video.v1.UpdateChannelRequest" ;;
    tokuly.video.v1.ChannelService/DeleteChannel) printf '%s\n' "tokuly.video.v1.DeleteChannelRequest" ;;
    tokuly.video.v1.ChannelService/ListMyChannels) printf '%s\n' "tokuly.video.v1.ListMyChannelsRequest" ;;
    tokuly.video.v1.ChannelService/SetDefaultChannel) printf '%s\n' "tokuly.video.v1.SetDefaultChannelRequest" ;;
    tokuly.video.v1.ChannelService/CheckChannelHandle) printf '%s\n' "tokuly.video.v1.CheckChannelHandleRequest" ;;
    tokuly.video.v1.ChannelService/GetChannel) printf '%s\n' "tokuly.video.v1.GetChannelRequest" ;;
    tokuly.video.v1.ChannelService/GetChannelPage) printf '%s\n' "tokuly.video.v1.GetChannelPageRequest" ;;
    tokuly.video.v1.ChannelService/ListChannelVideos) printf '%s\n' "tokuly.video.v1.ListChannelVideosRequest" ;;
    tokuly.video.v1.ChannelService/Subscribe) printf '%s\n' "tokuly.video.v1.SubscribeRequest" ;;
    tokuly.video.v1.ChannelService/Unsubscribe) printf '%s\n' "tokuly.video.v1.UnsubscribeRequest" ;;
    tokuly.video.v1.ChannelService/ListSubscriptions) printf '%s\n' "tokuly.video.v1.ListSubscriptionsRequest" ;;
    tokuly.video.v1.ChannelService/ListSubscribers) printf '%s\n' "tokuly.video.v1.ListSubscribersRequest" ;;
    tokuly.video.v1.ChannelService/ListRecommendedChannels) printf '%s\n' "tokuly.video.v1.ListRecommendedChannelsRequest" ;;
    tokuly.video.v1.PlaybackService/StartPlayback) printf '%s\n' "tokuly.video.v1.StartPlaybackRequest" ;;
    tokuly.video.v1.PlaybackService/ReportPlayback) printf '%s\n' "tokuly.video.v1.ReportPlaybackRequest" ;;
    tokuly.video.v1.PlaybackService/ListWatchHistory) printf '%s\n' "tokuly.video.v1.ListWatchHistoryRequest" ;;
    tokuly.video.v1.PlaybackService/RemoveWatchHistoryItem) printf '%s\n' "tokuly.video.v1.RemoveWatchHistoryItemRequest" ;;
    tokuly.video.v1.PlaybackService/ClearWatchHistory) printf '%s\n' "tokuly.video.v1.ClearWatchHistoryRequest" ;;
    tokuly.video.v1.PlaybackService/GetWatchHistorySettings) printf '%s\n' "tokuly.video.v1.GetWatchHistorySettingsRequest" ;;
    tokuly.video.v1.PlaybackService/SetWatchHistoryPaused) printf '%s\n' "tokuly.video.v1.SetWatchHistoryPausedRequest" ;;
    tokuly.video.v1.PlaylistService/CreatePlaylist) printf '%s\n' "tokuly.video.v1.CreatePlaylistRequest" ;;
    tokuly.video.v1.PlaylistService/UpdatePlaylist) printf '%s\n' "tokuly.video.v1.UpdatePlaylistRequest" ;;
    tokuly.video.v1.PlaylistService/DeletePlaylist) printf '%s\n' "tokuly.video.v1.DeletePlaylistRequest" ;;
    tokuly.video.v1.PlaylistService/GetPlaylist) printf '%s\n' "tokuly.video.v1.GetPlaylistRequest" ;;
    tokuly.video.v1.PlaylistService/ListMyPlaylists) printf '%s\n' "tokuly.video.v1.ListMyPlaylistsRequest" ;;
    tokuly.video.v1.PlaylistService/ListChannelPlaylists) printf '%s\n' "tokuly.video.v1.ListChannelPlaylistsRequest" ;;
    tokuly.video.v1.PlaylistService/ListPlaylistItems) printf '%s\n' "tokuly.video.v1.ListPlaylistItemsRequest" ;;
    tokuly.video.v1.PlaylistService/AddPlaylistItem) printf '%s\n' "tokuly.video.v1.AddPlaylistItemRequest" ;;
    tokuly.video.v1.PlaylistService/RemovePlaylistItem) printf '%s\n' "tokuly.video.v1.RemovePlaylistItemRequest" ;;
    tokuly.video.v1.PlaylistService/MovePlaylistItem) printf '%s\n' "tokuly.video.v1.MovePlaylistItemRequest" ;;
    tokuly.video.v1.StudioAnalyticsService/GetChannelAnalytics) printf '%s\n' "tokuly.video.v1.GetChannelAnalyticsRequest" ;;
    tokuly.video.v1.StudioAnalyticsService/GetVideoAnalytics) printf '%s\n' "tokuly.video.v1.GetVideoAnalyticsRequest" ;;
    tokuly.video.v1.StudioAnalyticsService/GetRealtimeAnalytics) printf '%s\n' "tokuly.video.v1.GetRealtimeAnalyticsRequest" ;;
    tokuly.video.v1.VideoFeedService/GetHomeFeed) printf '%s\n' "tokuly.video.v1.GetHomeFeedRequest" ;;
    tokuly.video.v1.VideoFeedService/GetSubscriptionsFeed) printf '%s\n' "tokuly.video.v1.GetSubscriptionsFeedRequest" ;;
    tokuly.video.v1.VideoFeedService/ListTrending) printf '%s\n' "tokuly.video.v1.ListTrendingRequest" ;;
    tokuly.video.v1.VideoFeedService/ListRelatedVideos) printf '%s\n' "tokuly.video.v1.ListRelatedVideosRequest" ;;
    tokuly.video.v1.VideoFeedService/MarkNotInterested) printf '%s\n' "tokuly.video.v1.MarkNotInterestedRequest" ;;
    tokuly.video.v1.VideoFeedService/UndoNotInterested) printf '%s\n' "tokuly.video.v1.UndoNotInterestedRequest" ;;
    tokuly.video.v1.VideoService/CreateVideo) printf '%s\n' "tokuly.video.v1.CreateVideoRequest" ;;
    tokuly.video.v1.VideoService/UpdateVideo) printf '%s\n' "tokuly.video.v1.UpdateVideoRequest" ;;
    tokuly.video.v1.VideoService/PublishVideo) printf '%s\n' "tokuly.video.v1.PublishVideoRequest" ;;
    tokuly.video.v1.VideoService/UnpublishVideo) printf '%s\n' "tokuly.video.v1.UnpublishVideoRequest" ;;
    tokuly.video.v1.VideoService/DeleteVideo) printf '%s\n' "tokuly.video.v1.DeleteVideoRequest" ;;
    tokuly.video.v1.VideoService/GetVideo) printf '%s\n' "tokuly.video.v1.GetVideoRequest" ;;
    tokuly.video.v1.VideoService/BatchGetVideos) printf '%s\n' "tokuly.video.v1.BatchGetVideosRequest" ;;
    tokuly.video.v1.VideoService/ListStudioVideos) printf '%s\n' "tokuly.video.v1.ListStudioVideosRequest" ;;
    tokuly.video.v1.VideoService/RateVideo) printf '%s\n' "tokuly.video.v1.RateVideoRequest" ;;
    tokuly.video.v1.VideoService/SuggestGames) printf '%s\n' "tokuly.video.v1.SuggestGamesRequest" ;;
    tokuly.video.v1.VideoService/AddSubtitle) printf '%s\n' "tokuly.video.v1.AddSubtitleRequest" ;;
    tokuly.video.v1.VideoService/UpdateSubtitle) printf '%s\n' "tokuly.video.v1.UpdateSubtitleRequest" ;;
    tokuly.video.v1.VideoService/DeleteSubtitle) printf '%s\n' "tokuly.video.v1.DeleteSubtitleRequest" ;;
    tokuly.video.v1.VideoService/ListSubtitles) printf '%s\n' "tokuly.video.v1.ListSubtitlesRequest" ;;
    tokuly.video.v1.WatchPartyService/CreateParty) printf '%s\n' "tokuly.video.v1.CreatePartyRequest" ;;
    tokuly.video.v1.WatchPartyService/PreviewParty) printf '%s\n' "tokuly.video.v1.PreviewPartyRequest" ;;
    tokuly.video.v1.WatchPartyService/JoinParty) printf '%s\n' "tokuly.video.v1.JoinPartyRequest" ;;
    tokuly.video.v1.WatchPartyService/GetParty) printf '%s\n' "tokuly.video.v1.GetPartyRequest" ;;
    tokuly.video.v1.WatchPartyService/HeartbeatParty) printf '%s\n' "tokuly.video.v1.HeartbeatPartyRequest" ;;
    tokuly.video.v1.WatchPartyService/LeaveParty) printf '%s\n' "tokuly.video.v1.LeavePartyRequest" ;;
    tokuly.video.v1.WatchPartyService/SetPartyPlayback) printf '%s\n' "tokuly.video.v1.SetPartyPlaybackRequest" ;;
    tokuly.video.v1.WatchPartyService/SetPartyVideo) printf '%s\n' "tokuly.video.v1.SetPartyVideoRequest" ;;
    tokuly.video.v1.WatchPartyService/SetPartyMemberRole) printf '%s\n' "tokuly.video.v1.SetPartyMemberRoleRequest" ;;
    tokuly.video.v1.WatchPartyService/RemovePartyMember) printf '%s\n' "tokuly.video.v1.RemovePartyMemberRequest" ;;
    tokuly.video.v1.WatchPartyService/UpdateParty) printf '%s\n' "tokuly.video.v1.UpdatePartyRequest" ;;
    tokuly.video.v1.WatchPartyService/SendPartyMessage) printf '%s\n' "tokuly.video.v1.SendPartyMessageRequest" ;;
    tokuly.video.v1.WatchPartyService/InviteToParty) printf '%s\n' "tokuly.video.v1.InviteToPartyRequest" ;;
    tokuly.video.v1.WatchPartyService/EndParty) printf '%s\n' "tokuly.video.v1.EndPartyRequest" ;;
    tokuly.wallet.v1.EarningsService/GetEarningsSummary) printf '%s\n' "tokuly.wallet.v1.GetEarningsSummaryRequest" ;;
    tokuly.wallet.v1.EarningsService/RequestPayout) printf '%s\n' "tokuly.wallet.v1.RequestPayoutRequest" ;;
    tokuly.wallet.v1.EarningsService/CancelPayoutRequest) printf '%s\n' "tokuly.wallet.v1.CancelPayoutRequestRequest" ;;
    tokuly.wallet.v1.EarningsService/ListPayoutRequests) printf '%s\n' "tokuly.wallet.v1.ListPayoutRequestsRequest" ;;
    tokuly.wallet.v1.WalletAdminService/ListPayoutQueue) printf '%s\n' "tokuly.wallet.v1.ListPayoutQueueRequest" ;;
    tokuly.wallet.v1.WalletAdminService/GetPayoutRequest) printf '%s\n' "tokuly.wallet.v1.GetPayoutRequestRequest" ;;
    tokuly.wallet.v1.WalletAdminService/ApprovePayout) printf '%s\n' "tokuly.wallet.v1.ApprovePayoutRequest" ;;
    tokuly.wallet.v1.WalletAdminService/RejectPayout) printf '%s\n' "tokuly.wallet.v1.RejectPayoutRequest" ;;
    tokuly.wallet.v1.WalletAdminService/MarkPayoutPaid) printf '%s\n' "tokuly.wallet.v1.MarkPayoutPaidRequest" ;;
    tokuly.wallet.v1.WalletAdminService/GetUserWallet) printf '%s\n' "tokuly.wallet.v1.GetUserWalletRequest" ;;
    tokuly.wallet.v1.WalletAdminService/ListUserLedgerEntries) printf '%s\n' "tokuly.wallet.v1.ListUserLedgerEntriesRequest" ;;
    tokuly.wallet.v1.WalletAdminService/AdjustBalance) printf '%s\n' "tokuly.wallet.v1.AdjustBalanceRequest" ;;
    tokuly.wallet.v1.WalletAdminService/ListAdjustments) printf '%s\n' "tokuly.wallet.v1.ListAdjustmentsRequest" ;;
    tokuly.wallet.v1.WalletAdminService/ListAllCoinPackages) printf '%s\n' "tokuly.wallet.v1.ListAllCoinPackagesRequest" ;;
    tokuly.wallet.v1.WalletAdminService/SaveCoinPackage) printf '%s\n' "tokuly.wallet.v1.SaveCoinPackageRequest" ;;
    tokuly.wallet.v1.WalletService/GetBalance) printf '%s\n' "tokuly.wallet.v1.GetBalanceRequest" ;;
    tokuly.wallet.v1.WalletService/ListLedgerEntries) printf '%s\n' "tokuly.wallet.v1.ListLedgerEntriesRequest" ;;
    tokuly.wallet.v1.WalletService/ListCoinPackages) printf '%s\n' "tokuly.wallet.v1.ListCoinPackagesRequest" ;;
    tokuly.wallet.v1.WalletService/StartPurchase) printf '%s\n' "tokuly.wallet.v1.StartPurchaseRequest" ;;
    tokuly.wallet.v1.WalletService/ConfirmPurchase) printf '%s\n' "tokuly.wallet.v1.ConfirmPurchaseRequest" ;;
    tokuly.wallet.v1.WalletService/CancelPurchase) printf '%s\n' "tokuly.wallet.v1.CancelPurchaseRequest" ;;
    tokuly.wallet.v1.WalletService/GetPurchase) printf '%s\n' "tokuly.wallet.v1.GetPurchaseRequest" ;;
    tokuly.wallet.v1.WalletService/ListPurchases) printf '%s\n' "tokuly.wallet.v1.ListPurchasesRequest" ;;
    tokuly.wallet.v1.WalletService/GetDailyBonus) printf '%s\n' "tokuly.wallet.v1.GetDailyBonusRequest" ;;
    tokuly.wallet.v1.WalletService/ClaimDailyBonus) printf '%s\n' "tokuly.wallet.v1.ClaimDailyBonusRequest" ;;
    tokuly.wallet.v1.WalletService/GetSpendingLimit) printf '%s\n' "tokuly.wallet.v1.GetSpendingLimitRequest" ;;
    tokuly.wallet.v1.WalletService/SetSpendingLimit) printf '%s\n' "tokuly.wallet.v1.SetSpendingLimitRequest" ;;
    *) return 1 ;;
  esac
}

tokuly__rpc_response_type() {
  case "$1/$2" in
    tokuly.admin.v1.AnnouncementService/ListAnnouncements) printf '%s\n' "tokuly.admin.v1.ListAnnouncementsResponse" ;;
    tokuly.admin.v1.AnnouncementService/GetAnnouncement) printf '%s\n' "tokuly.admin.v1.GetAnnouncementResponse" ;;
    tokuly.admin.v1.AnnouncementService/ListManagedAnnouncements) printf '%s\n' "tokuly.admin.v1.ListManagedAnnouncementsResponse" ;;
    tokuly.admin.v1.AnnouncementService/GetManagedAnnouncement) printf '%s\n' "tokuly.admin.v1.GetManagedAnnouncementResponse" ;;
    tokuly.admin.v1.AnnouncementService/CreateAnnouncement) printf '%s\n' "tokuly.admin.v1.CreateAnnouncementResponse" ;;
    tokuly.admin.v1.AnnouncementService/UpdateAnnouncement) printf '%s\n' "tokuly.admin.v1.UpdateAnnouncementResponse" ;;
    tokuly.admin.v1.AnnouncementService/PublishAnnouncement) printf '%s\n' "tokuly.admin.v1.PublishAnnouncementResponse" ;;
    tokuly.admin.v1.AnnouncementService/UnpublishAnnouncement) printf '%s\n' "tokuly.admin.v1.UnpublishAnnouncementResponse" ;;
    tokuly.admin.v1.AnnouncementService/DeleteAnnouncement) printf '%s\n' "tokuly.admin.v1.DeleteAnnouncementResponse" ;;
    tokuly.admin.v1.FeatureFlagService/ListFlags) printf '%s\n' "tokuly.admin.v1.ListFlagsResponse" ;;
    tokuly.admin.v1.FeatureFlagService/CreateFlag) printf '%s\n' "tokuly.admin.v1.CreateFlagResponse" ;;
    tokuly.admin.v1.FeatureFlagService/UpdateFlag) printf '%s\n' "tokuly.admin.v1.UpdateFlagResponse" ;;
    tokuly.admin.v1.FeatureFlagService/DeleteFlag) printf '%s\n' "tokuly.admin.v1.DeleteFlagResponse" ;;
    tokuly.admin.v1.FeatureFlagService/EvaluateFlags) printf '%s\n' "tokuly.admin.v1.EvaluateFlagsResponse" ;;
    tokuly.admin.v1.ModerationService/ListCases) printf '%s\n' "tokuly.admin.v1.ListCasesResponse" ;;
    tokuly.admin.v1.ModerationService/GetCase) printf '%s\n' "tokuly.admin.v1.GetCaseResponse" ;;
    tokuly.admin.v1.ModerationService/GetReportedProfile) printf '%s\n' "tokuly.admin.v1.GetReportedProfileResponse" ;;
    tokuly.admin.v1.ModerationService/ListCaseReports) printf '%s\n' "tokuly.admin.v1.ListCaseReportsResponse" ;;
    tokuly.admin.v1.ModerationService/AssignCase) printf '%s\n' "tokuly.admin.v1.AssignCaseResponse" ;;
    tokuly.admin.v1.ModerationService/AddCaseNote) printf '%s\n' "tokuly.admin.v1.AddCaseNoteResponse" ;;
    tokuly.admin.v1.ModerationService/ResolveCase) printf '%s\n' "tokuly.admin.v1.ResolveCaseResponse" ;;
    tokuly.admin.v1.ModerationService/ReopenCase) printf '%s\n' "tokuly.admin.v1.ReopenCaseResponse" ;;
    tokuly.admin.v1.ModerationService/TakedownContent) printf '%s\n' "tokuly.admin.v1.TakedownContentResponse" ;;
    tokuly.admin.v1.ModerationService/ListModerationActions) printf '%s\n' "tokuly.admin.v1.ListModerationActionsResponse" ;;
    tokuly.admin.v1.ServerSettingsService/ListServerSettings) printf '%s\n' "tokuly.admin.v1.ListServerSettingsResponse" ;;
    tokuly.admin.v1.ServerSettingsService/UpdateServerSetting) printf '%s\n' "tokuly.admin.v1.UpdateServerSettingResponse" ;;
    tokuly.admin.v1.ServerSettingsService/ExportServerSettings) printf '%s\n' "tokuly.admin.v1.ExportServerSettingsResponse" ;;
    tokuly.admin.v1.ServerSettingsService/ListServerSettingChanges) printf '%s\n' "tokuly.admin.v1.ListServerSettingChangesResponse" ;;
    tokuly.admin.v1.SystemService/GetServerStats) printf '%s\n' "tokuly.admin.v1.GetServerStatsResponse" ;;
    tokuly.admin.v1.SystemService/ListAuditLog) printf '%s\n' "tokuly.admin.v1.ListAuditLogResponse" ;;
    tokuly.admin.v1.SystemService/ListDeadLetters) printf '%s\n' "tokuly.admin.v1.ListDeadLettersResponse" ;;
    tokuly.admin.v1.SystemService/RedriveDeadLetters) printf '%s\n' "tokuly.admin.v1.RedriveDeadLettersResponse" ;;
    tokuly.admin.v1.UserAdminService/SearchUsers) printf '%s\n' "tokuly.admin.v1.SearchUsersResponse" ;;
    tokuly.admin.v1.UserAdminService/GetUser) printf '%s\n' "tokuly.admin.v1.GetUserResponse" ;;
    tokuly.admin.v1.UserAdminService/WarnUser) printf '%s\n' "tokuly.admin.v1.WarnUserResponse" ;;
    tokuly.admin.v1.UserAdminService/SuspendUser) printf '%s\n' "tokuly.admin.v1.SuspendUserResponse" ;;
    tokuly.admin.v1.UserAdminService/UnsuspendUser) printf '%s\n' "tokuly.admin.v1.UnsuspendUserResponse" ;;
    tokuly.admin.v1.UserAdminService/SetUserVerified) printf '%s\n' "tokuly.admin.v1.SetUserVerifiedResponse" ;;
    tokuly.admin.v1.UserAdminService/SetUserRoles) printf '%s\n' "tokuly.admin.v1.SetUserRolesResponse" ;;
    tokuly.admin.v1.UserAdminService/RevokeUserSessions) printf '%s\n' "tokuly.admin.v1.RevokeUserSessionsResponse" ;;
    tokuly.ask.v1.AskModerationService/InspectQuestion) printf '%s\n' "tokuly.ask.v1.InspectQuestionResponse" ;;
    tokuly.ask.v1.AskModerationService/InspectPromptResponse) printf '%s\n' "tokuly.ask.v1.InspectPromptResponseResponse" ;;
    tokuly.ask.v1.AskModerationService/InspectFlame) printf '%s\n' "tokuly.ask.v1.InspectFlameResponse" ;;
    tokuly.ask.v1.AskModerationService/ListPollQuestions) printf '%s\n' "tokuly.ask.v1.ListPollQuestionsResponse" ;;
    tokuly.ask.v1.AskModerationService/AddPollQuestion) printf '%s\n' "tokuly.ask.v1.AddPollQuestionResponse" ;;
    tokuly.ask.v1.AskModerationService/SetPollQuestionEnabled) printf '%s\n' "tokuly.ask.v1.SetPollQuestionEnabledResponse" ;;
    tokuly.ask.v1.ComplimentService/GetRound) printf '%s\n' "tokuly.ask.v1.GetRoundResponse" ;;
    tokuly.ask.v1.ComplimentService/Vote) printf '%s\n' "tokuly.ask.v1.VoteResponse" ;;
    tokuly.ask.v1.ComplimentService/SkipPoll) printf '%s\n' "tokuly.ask.v1.SkipPollResponse" ;;
    tokuly.ask.v1.ComplimentService/ShufflePoll) printf '%s\n' "tokuly.ask.v1.ShufflePollResponse" ;;
    tokuly.ask.v1.ComplimentService/ListFlames) printf '%s\n' "tokuly.ask.v1.ListFlamesResponse" ;;
    tokuly.ask.v1.ComplimentService/GetFlameSummary) printf '%s\n' "tokuly.ask.v1.GetFlameSummaryResponse" ;;
    tokuly.ask.v1.ComplimentService/MarkFlamesSeen) printf '%s\n' "tokuly.ask.v1.MarkFlamesSeenResponse" ;;
    tokuly.ask.v1.ComplimentService/BuyHint) printf '%s\n' "tokuly.ask.v1.BuyHintResponse" ;;
    tokuly.ask.v1.ComplimentService/GetTopFlames) printf '%s\n' "tokuly.ask.v1.GetTopFlamesResponse" ;;
    tokuly.ask.v1.PromptService/CreatePrompt) printf '%s\n' "tokuly.ask.v1.CreatePromptResponse" ;;
    tokuly.ask.v1.PromptService/ClosePrompt) printf '%s\n' "tokuly.ask.v1.ClosePromptResponse" ;;
    tokuly.ask.v1.PromptService/DeletePrompt) printf '%s\n' "tokuly.ask.v1.DeletePromptResponse" ;;
    tokuly.ask.v1.PromptService/GetPrompt) printf '%s\n' "tokuly.ask.v1.GetPromptResponse" ;;
    tokuly.ask.v1.PromptService/ListPrompts) printf '%s\n' "tokuly.ask.v1.ListPromptsResponse" ;;
    tokuly.ask.v1.PromptService/ListFriendPrompts) printf '%s\n' "tokuly.ask.v1.ListFriendPromptsResponse" ;;
    tokuly.ask.v1.PromptService/RespondToPrompt) printf '%s\n' "tokuly.ask.v1.RespondToPromptResponse" ;;
    tokuly.ask.v1.PromptService/ListPromptResponses) printf '%s\n' "tokuly.ask.v1.ListPromptResponsesResponse" ;;
    tokuly.ask.v1.PromptService/ListPublishedResponses) printf '%s\n' "tokuly.ask.v1.ListPublishedResponsesResponse" ;;
    tokuly.ask.v1.PromptService/SetResponsePublished) printf '%s\n' "tokuly.ask.v1.SetResponsePublishedResponse" ;;
    tokuly.ask.v1.PromptService/ReleaseResponse) printf '%s\n' "tokuly.ask.v1.ReleaseResponseResponse" ;;
    tokuly.ask.v1.PromptService/DeleteResponse) printf '%s\n' "tokuly.ask.v1.DeleteResponseResponse" ;;
    tokuly.ask.v1.QuestionBoxService/GetSettings) printf '%s\n' "tokuly.ask.v1.GetSettingsResponse" ;;
    tokuly.ask.v1.QuestionBoxService/UpdateSettings) printf '%s\n' "tokuly.ask.v1.UpdateSettingsResponse" ;;
    tokuly.ask.v1.QuestionBoxService/GetBox) printf '%s\n' "tokuly.ask.v1.GetBoxResponse" ;;
    tokuly.ask.v1.QuestionBoxService/AskQuestion) printf '%s\n' "tokuly.ask.v1.AskQuestionResponse" ;;
    tokuly.ask.v1.QuestionBoxService/ListAskedQuestions) printf '%s\n' "tokuly.ask.v1.ListAskedQuestionsResponse" ;;
    tokuly.ask.v1.QuestionBoxService/WithdrawQuestion) printf '%s\n' "tokuly.ask.v1.WithdrawQuestionResponse" ;;
    tokuly.ask.v1.QuestionBoxService/ListInbox) printf '%s\n' "tokuly.ask.v1.ListInboxResponse" ;;
    tokuly.ask.v1.QuestionBoxService/GetInboxCounts) printf '%s\n' "tokuly.ask.v1.GetInboxCountsResponse" ;;
    tokuly.ask.v1.QuestionBoxService/MarkQuestionsRead) printf '%s\n' "tokuly.ask.v1.MarkQuestionsReadResponse" ;;
    tokuly.ask.v1.QuestionBoxService/MoveQuestion) printf '%s\n' "tokuly.ask.v1.MoveQuestionResponse" ;;
    tokuly.ask.v1.QuestionBoxService/DeleteQuestion) printf '%s\n' "tokuly.ask.v1.DeleteQuestionResponse" ;;
    tokuly.ask.v1.QuestionBoxService/AnswerQuestion) printf '%s\n' "tokuly.ask.v1.AnswerQuestionResponse" ;;
    tokuly.ask.v1.QuestionBoxService/UpdateAnswer) printf '%s\n' "tokuly.ask.v1.UpdateAnswerResponse" ;;
    tokuly.ask.v1.QuestionBoxService/DeleteAnswer) printf '%s\n' "tokuly.ask.v1.DeleteAnswerResponse" ;;
    tokuly.ask.v1.QuestionBoxService/ListAnswers) printf '%s\n' "tokuly.ask.v1.ListAnswersResponse" ;;
    tokuly.ask.v1.QuestionBoxService/GetQuestion) printf '%s\n' "tokuly.ask.v1.GetQuestionResponse" ;;
    tokuly.ask.v1.QuestionBoxService/BlockSender) printf '%s\n' "tokuly.ask.v1.BlockSenderResponse" ;;
    tokuly.ask.v1.QuestionBoxService/ListSenderBlocks) printf '%s\n' "tokuly.ask.v1.ListSenderBlocksResponse" ;;
    tokuly.ask.v1.QuestionBoxService/UnblockSender) printf '%s\n' "tokuly.ask.v1.UnblockSenderResponse" ;;
    tokuly.chat.v1.AssistAdminService/GetAssistInstance) printf '%s\n' "tokuly.chat.v1.GetAssistInstanceResponse" ;;
    tokuly.chat.v1.AssistAdminService/UpdateAssistProvider) printf '%s\n' "tokuly.chat.v1.UpdateAssistProviderResponse" ;;
    tokuly.chat.v1.AssistAdminService/SetDefaultAssistProvider) printf '%s\n' "tokuly.chat.v1.SetDefaultAssistProviderResponse" ;;
    tokuly.chat.v1.AssistService/RewriteDraft) printf '%s\n' "tokuly.chat.v1.RewriteDraftResponse" ;;
    tokuly.chat.v1.AssistService/SuggestReplies) printf '%s\n' "tokuly.chat.v1.SuggestRepliesResponse" ;;
    tokuly.chat.v1.AssistService/TranslateMessage) printf '%s\n' "tokuly.chat.v1.TranslateMessageResponse" ;;
    tokuly.chat.v1.AssistService/GetAssistSettings) printf '%s\n' "tokuly.chat.v1.GetAssistSettingsResponse" ;;
    tokuly.chat.v1.AssistService/ChooseAssistProvider) printf '%s\n' "tokuly.chat.v1.ChooseAssistProviderResponse" ;;
    tokuly.chat.v1.AssistService/SetOwnApiKey) printf '%s\n' "tokuly.chat.v1.SetOwnApiKeyResponse" ;;
    tokuly.chat.v1.AssistService/RemoveOwnApiKey) printf '%s\n' "tokuly.chat.v1.RemoveOwnApiKeyResponse" ;;
    tokuly.chat.v1.AssistService/SetAiMessageConsent) printf '%s\n' "tokuly.chat.v1.SetAiMessageConsentResponse" ;;
    tokuly.chat.v1.AssistService/OpenBotConversation) printf '%s\n' "tokuly.chat.v1.OpenBotConversationResponse" ;;
    tokuly.chat.v1.AssistService/SetBotEnabled) printf '%s\n' "tokuly.chat.v1.SetBotEnabledResponse" ;;
    tokuly.chat.v1.AssistService/SetBotToolAllowed) printf '%s\n' "tokuly.chat.v1.SetBotToolAllowedResponse" ;;
    tokuly.chat.v1.CallService/StartCall) printf '%s\n' "tokuly.chat.v1.StartCallResponse" ;;
    tokuly.chat.v1.CallService/JoinCall) printf '%s\n' "tokuly.chat.v1.JoinCallResponse" ;;
    tokuly.chat.v1.CallService/DeclineCall) printf '%s\n' "tokuly.chat.v1.DeclineCallResponse" ;;
    tokuly.chat.v1.CallService/LeaveCall) printf '%s\n' "tokuly.chat.v1.LeaveCallResponse" ;;
    tokuly.chat.v1.CallService/GetCall) printf '%s\n' "tokuly.chat.v1.GetCallResponse" ;;
    tokuly.chat.v1.CallService/ListCalls) printf '%s\n' "tokuly.chat.v1.ListCallsResponse" ;;
    tokuly.chat.v1.ConversationService/GetCapabilities) printf '%s\n' "tokuly.chat.v1.GetCapabilitiesResponse" ;;
    tokuly.chat.v1.ConversationService/OpenDirect) printf '%s\n' "tokuly.chat.v1.OpenDirectResponse" ;;
    tokuly.chat.v1.ConversationService/CreateGroup) printf '%s\n' "tokuly.chat.v1.CreateGroupResponse" ;;
    tokuly.chat.v1.ConversationService/GetConversation) printf '%s\n' "tokuly.chat.v1.GetConversationResponse" ;;
    tokuly.chat.v1.ConversationService/ListConversations) printf '%s\n' "tokuly.chat.v1.ListConversationsResponse" ;;
    tokuly.chat.v1.ConversationService/UpdateGroup) printf '%s\n' "tokuly.chat.v1.UpdateGroupResponse" ;;
    tokuly.chat.v1.ConversationService/ListMembers) printf '%s\n' "tokuly.chat.v1.ListMembersResponse" ;;
    tokuly.chat.v1.ConversationService/AddMembers) printf '%s\n' "tokuly.chat.v1.AddMembersResponse" ;;
    tokuly.chat.v1.ConversationService/RemoveMember) printf '%s\n' "tokuly.chat.v1.RemoveMemberResponse" ;;
    tokuly.chat.v1.ConversationService/SetMemberRole) printf '%s\n' "tokuly.chat.v1.SetMemberRoleResponse" ;;
    tokuly.chat.v1.ConversationService/LeaveConversation) printf '%s\n' "tokuly.chat.v1.LeaveConversationResponse" ;;
    tokuly.chat.v1.ConversationService/UpdatePreferences) printf '%s\n' "tokuly.chat.v1.UpdatePreferencesResponse" ;;
    tokuly.chat.v1.ConversationService/HideConversation) printf '%s\n' "tokuly.chat.v1.HideConversationResponse" ;;
    tokuly.chat.v1.ConversationService/RespondToRequest) printf '%s\n' "tokuly.chat.v1.RespondToRequestResponse" ;;
    tokuly.chat.v1.ConversationService/MarkRead) printf '%s\n' "tokuly.chat.v1.MarkReadResponse" ;;
    tokuly.chat.v1.ConversationService/GetUnreadCounts) printf '%s\n' "tokuly.chat.v1.GetUnreadCountsResponse" ;;
    tokuly.chat.v1.MessageService/SendMessage) printf '%s\n' "tokuly.chat.v1.SendMessageResponse" ;;
    tokuly.chat.v1.MessageService/SendHello) printf '%s\n' "tokuly.chat.v1.SendHelloResponse" ;;
    tokuly.chat.v1.MessageService/EditMessage) printf '%s\n' "tokuly.chat.v1.EditMessageResponse" ;;
    tokuly.chat.v1.MessageService/DeleteMessage) printf '%s\n' "tokuly.chat.v1.DeleteMessageResponse" ;;
    tokuly.chat.v1.MessageService/GetMessage) printf '%s\n' "tokuly.chat.v1.GetMessageResponse" ;;
    tokuly.chat.v1.MessageService/ListMessages) printf '%s\n' "tokuly.chat.v1.ListMessagesResponse" ;;
    tokuly.chat.v1.MessageService/SearchMessages) printf '%s\n' "tokuly.chat.v1.SearchMessagesResponse" ;;
    tokuly.chat.v1.MessageService/ForwardMessages) printf '%s\n' "tokuly.chat.v1.ForwardMessagesResponse" ;;
    tokuly.chat.v1.MessageService/AddReaction) printf '%s\n' "tokuly.chat.v1.AddReactionResponse" ;;
    tokuly.chat.v1.MessageService/RemoveReaction) printf '%s\n' "tokuly.chat.v1.RemoveReactionResponse" ;;
    tokuly.chat.v1.MessageService/ListReactions) printf '%s\n' "tokuly.chat.v1.ListReactionsResponse" ;;
    tokuly.chat.v1.MessageService/PinMessage) printf '%s\n' "tokuly.chat.v1.PinMessageResponse" ;;
    tokuly.chat.v1.MessageService/UnpinMessage) printf '%s\n' "tokuly.chat.v1.UnpinMessageResponse" ;;
    tokuly.chat.v1.MessageService/ListPinnedMessages) printf '%s\n' "tokuly.chat.v1.ListPinnedMessagesResponse" ;;
    tokuly.chat.v1.MessageService/ListReadReceipts) printf '%s\n' "tokuly.chat.v1.ListReadReceiptsResponse" ;;
    tokuly.chat.v1.MessageService/ListSharedMedia) printf '%s\n' "tokuly.chat.v1.ListSharedMediaResponse" ;;
    tokuly.chat.v1.PovService/RequestPov) printf '%s\n' "tokuly.chat.v1.RequestPovResponse" ;;
    tokuly.chat.v1.PovService/AnswerPov) printf '%s\n' "tokuly.chat.v1.AnswerPovResponse" ;;
    tokuly.chat.v1.PovService/DeclinePov) printf '%s\n' "tokuly.chat.v1.DeclinePovResponse" ;;
    tokuly.chat.v1.PovService/CancelPov) printf '%s\n' "tokuly.chat.v1.CancelPovResponse" ;;
    tokuly.chat.v1.PovService/SavePov) printf '%s\n' "tokuly.chat.v1.SavePovResponse" ;;
    tokuly.community.v1.CommunityBoardService/CreateChannel) printf '%s\n' "tokuly.community.v1.CreateChannelResponse" ;;
    tokuly.community.v1.CommunityBoardService/UpdateChannel) printf '%s\n' "tokuly.community.v1.UpdateChannelResponse" ;;
    tokuly.community.v1.CommunityBoardService/DeleteChannel) printf '%s\n' "tokuly.community.v1.DeleteChannelResponse" ;;
    tokuly.community.v1.CommunityBoardService/ReorderChannels) printf '%s\n' "tokuly.community.v1.ReorderChannelsResponse" ;;
    tokuly.community.v1.CommunityBoardService/ListChannels) printf '%s\n' "tokuly.community.v1.ListChannelsResponse" ;;
    tokuly.community.v1.CommunityBoardService/CreateThread) printf '%s\n' "tokuly.community.v1.CreateThreadResponse" ;;
    tokuly.community.v1.CommunityBoardService/GetThread) printf '%s\n' "tokuly.community.v1.GetThreadResponse" ;;
    tokuly.community.v1.CommunityBoardService/UpdateThread) printf '%s\n' "tokuly.community.v1.UpdateThreadResponse" ;;
    tokuly.community.v1.CommunityBoardService/DeleteThread) printf '%s\n' "tokuly.community.v1.DeleteThreadResponse" ;;
    tokuly.community.v1.CommunityBoardService/ListThreads) printf '%s\n' "tokuly.community.v1.ListThreadsResponse" ;;
    tokuly.community.v1.CommunityBoardService/ListAnnouncements) printf '%s\n' "tokuly.community.v1.ListAnnouncementsResponse" ;;
    tokuly.community.v1.CommunityBoardService/ListFollowedThreads) printf '%s\n' "tokuly.community.v1.ListFollowedThreadsResponse" ;;
    tokuly.community.v1.CommunityBoardService/PinThread) printf '%s\n' "tokuly.community.v1.PinThreadResponse" ;;
    tokuly.community.v1.CommunityBoardService/LockThread) printf '%s\n' "tokuly.community.v1.LockThreadResponse" ;;
    tokuly.community.v1.CommunityBoardService/SetAnnouncement) printf '%s\n' "tokuly.community.v1.SetAnnouncementResponse" ;;
    tokuly.community.v1.CommunityBoardService/SetThreadFollow) printf '%s\n' "tokuly.community.v1.SetThreadFollowResponse" ;;
    tokuly.community.v1.CommunityBoardService/MarkRead) printf '%s\n' "tokuly.community.v1.MarkReadResponse" ;;
    tokuly.community.v1.CommunityBoardService/VotePoll) printf '%s\n' "tokuly.community.v1.VotePollResponse" ;;
    tokuly.community.v1.CommunityBoardService/ClosePoll) printf '%s\n' "tokuly.community.v1.ClosePollResponse" ;;
    tokuly.community.v1.CommunityBoardService/CreateReply) printf '%s\n' "tokuly.community.v1.CreateReplyResponse" ;;
    tokuly.community.v1.CommunityBoardService/GetReply) printf '%s\n' "tokuly.community.v1.GetReplyResponse" ;;
    tokuly.community.v1.CommunityBoardService/UpdateReply) printf '%s\n' "tokuly.community.v1.UpdateReplyResponse" ;;
    tokuly.community.v1.CommunityBoardService/DeleteReply) printf '%s\n' "tokuly.community.v1.DeleteReplyResponse" ;;
    tokuly.community.v1.CommunityBoardService/ListReplies) printf '%s\n' "tokuly.community.v1.ListRepliesResponse" ;;
    tokuly.community.v1.CommunityDiscoveryService/ListDirectory) printf '%s\n' "tokuly.community.v1.ListDirectoryResponse" ;;
    tokuly.community.v1.CommunityDiscoveryService/ListTrending) printf '%s\n' "tokuly.community.v1.ListTrendingResponse" ;;
    tokuly.community.v1.CommunityDiscoveryService/ListFriendsCommunities) printf '%s\n' "tokuly.community.v1.ListFriendsCommunitiesResponse" ;;
    tokuly.community.v1.CommunityDiscoveryService/ListSchoolCommunities) printf '%s\n' "tokuly.community.v1.ListSchoolCommunitiesResponse" ;;
    tokuly.community.v1.CommunityDiscoveryService/ListPopularTags) printf '%s\n' "tokuly.community.v1.ListPopularTagsResponse" ;;
    tokuly.community.v1.CommunityEventService/CreateEvent) printf '%s\n' "tokuly.community.v1.CreateEventResponse" ;;
    tokuly.community.v1.CommunityEventService/UpdateEvent) printf '%s\n' "tokuly.community.v1.UpdateEventResponse" ;;
    tokuly.community.v1.CommunityEventService/CancelEvent) printf '%s\n' "tokuly.community.v1.CancelEventResponse" ;;
    tokuly.community.v1.CommunityEventService/DeleteEvent) printf '%s\n' "tokuly.community.v1.DeleteEventResponse" ;;
    tokuly.community.v1.CommunityEventService/GetEvent) printf '%s\n' "tokuly.community.v1.GetEventResponse" ;;
    tokuly.community.v1.CommunityEventService/ListEvents) printf '%s\n' "tokuly.community.v1.ListEventsResponse" ;;
    tokuly.community.v1.CommunityEventService/ListMyEvents) printf '%s\n' "tokuly.community.v1.ListMyEventsResponse" ;;
    tokuly.community.v1.CommunityEventService/Rsvp) printf '%s\n' "tokuly.community.v1.RsvpResponse" ;;
    tokuly.community.v1.CommunityEventService/ListAttendees) printf '%s\n' "tokuly.community.v1.ListAttendeesResponse" ;;
    tokuly.community.v1.CommunityEventService/GetCheckInCode) printf '%s\n' "tokuly.community.v1.GetCheckInCodeResponse" ;;
    tokuly.community.v1.CommunityEventService/CheckIn) printf '%s\n' "tokuly.community.v1.CheckInResponse" ;;
    tokuly.community.v1.CommunityEventService/CheckInAttendee) printf '%s\n' "tokuly.community.v1.CheckInAttendeeResponse" ;;
    tokuly.community.v1.CommunityModerationService/RemoveMember) printf '%s\n' "tokuly.community.v1.RemoveMemberResponse" ;;
    tokuly.community.v1.CommunityModerationService/BanMember) printf '%s\n' "tokuly.community.v1.BanMemberResponse" ;;
    tokuly.community.v1.CommunityModerationService/UnbanMember) printf '%s\n' "tokuly.community.v1.UnbanMemberResponse" ;;
    tokuly.community.v1.CommunityModerationService/ListBans) printf '%s\n' "tokuly.community.v1.ListBansResponse" ;;
    tokuly.community.v1.CommunityModerationService/TimeoutMember) printf '%s\n' "tokuly.community.v1.TimeoutMemberResponse" ;;
    tokuly.community.v1.CommunityModerationService/ClearTimeout) printf '%s\n' "tokuly.community.v1.ClearTimeoutResponse" ;;
    tokuly.community.v1.CommunityModerationService/GetSafetySettings) printf '%s\n' "tokuly.community.v1.GetSafetySettingsResponse" ;;
    tokuly.community.v1.CommunityModerationService/UpdateSafetySettings) printf '%s\n' "tokuly.community.v1.UpdateSafetySettingsResponse" ;;
    tokuly.community.v1.CommunityModerationService/SetSlowMode) printf '%s\n' "tokuly.community.v1.SetSlowModeResponse" ;;
    tokuly.community.v1.CommunityModerationService/ListReviewQueue) printf '%s\n' "tokuly.community.v1.ListReviewQueueResponse" ;;
    tokuly.community.v1.CommunityModerationService/ReviewPost) printf '%s\n' "tokuly.community.v1.ReviewPostResponse" ;;
    tokuly.community.v1.CommunityModerationService/RevealAuthor) printf '%s\n' "tokuly.community.v1.RevealAuthorResponse" ;;
    tokuly.community.v1.CommunityModerationService/GetContentHistory) printf '%s\n' "tokuly.community.v1.GetContentHistoryResponse" ;;
    tokuly.community.v1.CommunityModerationService/ListModerationLog) printf '%s\n' "tokuly.community.v1.ListModerationLogResponse" ;;
    tokuly.community.v1.CommunityService/CreateCommunity) printf '%s\n' "tokuly.community.v1.CreateCommunityResponse" ;;
    tokuly.community.v1.CommunityService/GetCommunity) printf '%s\n' "tokuly.community.v1.GetCommunityResponse" ;;
    tokuly.community.v1.CommunityService/UpdateCommunity) printf '%s\n' "tokuly.community.v1.UpdateCommunityResponse" ;;
    tokuly.community.v1.CommunityService/DeleteCommunity) printf '%s\n' "tokuly.community.v1.DeleteCommunityResponse" ;;
    tokuly.community.v1.CommunityService/CheckHandle) printf '%s\n' "tokuly.community.v1.CheckHandleResponse" ;;
    tokuly.community.v1.CommunityService/TransferOwnership) printf '%s\n' "tokuly.community.v1.TransferOwnershipResponse" ;;
    tokuly.community.v1.CommunityService/ListMyCommunities) printf '%s\n' "tokuly.community.v1.ListMyCommunitiesResponse" ;;
    tokuly.community.v1.CommunityService/ListUserCommunities) printf '%s\n' "tokuly.community.v1.ListUserCommunitiesResponse" ;;
    tokuly.community.v1.CommunityService/JoinCommunity) printf '%s\n' "tokuly.community.v1.JoinCommunityResponse" ;;
    tokuly.community.v1.CommunityService/PreviewInvite) printf '%s\n' "tokuly.community.v1.PreviewInviteResponse" ;;
    tokuly.community.v1.CommunityService/LeaveCommunity) printf '%s\n' "tokuly.community.v1.LeaveCommunityResponse" ;;
    tokuly.community.v1.CommunityService/CancelJoinRequest) printf '%s\n' "tokuly.community.v1.CancelJoinRequestResponse" ;;
    tokuly.community.v1.CommunityService/ListJoinRequests) printf '%s\n' "tokuly.community.v1.ListJoinRequestsResponse" ;;
    tokuly.community.v1.CommunityService/RespondJoinRequest) printf '%s\n' "tokuly.community.v1.RespondJoinRequestResponse" ;;
    tokuly.community.v1.CommunityService/ListMembers) printf '%s\n' "tokuly.community.v1.ListMembersResponse" ;;
    tokuly.community.v1.CommunityService/GetMember) printf '%s\n' "tokuly.community.v1.GetMemberResponse" ;;
    tokuly.community.v1.CommunityService/SetMemberRole) printf '%s\n' "tokuly.community.v1.SetMemberRoleResponse" ;;
    tokuly.community.v1.CommunityService/UpdateMembership) printf '%s\n' "tokuly.community.v1.UpdateMembershipResponse" ;;
    tokuly.community.v1.CommunityService/CreateInvite) printf '%s\n' "tokuly.community.v1.CreateInviteResponse" ;;
    tokuly.community.v1.CommunityService/ListInvites) printf '%s\n' "tokuly.community.v1.ListInvitesResponse" ;;
    tokuly.community.v1.CommunityService/RevokeInvite) printf '%s\n' "tokuly.community.v1.RevokeInviteResponse" ;;
    tokuly.dev.v1.AppService/CreateApp) printf '%s\n' "tokuly.dev.v1.CreateAppResponse" ;;
    tokuly.dev.v1.AppService/UpdateApp) printf '%s\n' "tokuly.dev.v1.UpdateAppResponse" ;;
    tokuly.dev.v1.AppService/GetApp) printf '%s\n' "tokuly.dev.v1.GetAppResponse" ;;
    tokuly.dev.v1.AppService/ListApps) printf '%s\n' "tokuly.dev.v1.ListAppsResponse" ;;
    tokuly.dev.v1.AppService/DeleteApp) printf '%s\n' "tokuly.dev.v1.DeleteAppResponse" ;;
    tokuly.dev.v1.AppService/RotateClientSecret) printf '%s\n' "tokuly.dev.v1.RotateClientSecretResponse" ;;
    tokuly.dev.v1.AppService/ListAppUsers) printf '%s\n' "tokuly.dev.v1.ListAppUsersResponse" ;;
    tokuly.dev.v1.AuthorizationService/GetPublicApp) printf '%s\n' "tokuly.dev.v1.GetPublicAppResponse" ;;
    tokuly.dev.v1.AuthorizationService/GetConsent) printf '%s\n' "tokuly.dev.v1.GetConsentResponse" ;;
    tokuly.dev.v1.AuthorizationService/ApproveAuthorization) printf '%s\n' "tokuly.dev.v1.ApproveAuthorizationResponse" ;;
    tokuly.dev.v1.AuthorizationService/DenyAuthorization) printf '%s\n' "tokuly.dev.v1.DenyAuthorizationResponse" ;;
    tokuly.dev.v1.AuthorizationService/GetDeviceConsent) printf '%s\n' "tokuly.dev.v1.GetDeviceConsentResponse" ;;
    tokuly.dev.v1.AuthorizationService/ApproveDevice) printf '%s\n' "tokuly.dev.v1.ApproveDeviceResponse" ;;
    tokuly.dev.v1.AuthorizationService/DenyDevice) printf '%s\n' "tokuly.dev.v1.DenyDeviceResponse" ;;
    tokuly.dev.v1.AuthorizationService/ListAuthorizedApps) printf '%s\n' "tokuly.dev.v1.ListAuthorizedAppsResponse" ;;
    tokuly.dev.v1.AuthorizationService/RevokeAuthorizedApp) printf '%s\n' "tokuly.dev.v1.RevokeAuthorizedAppResponse" ;;
    tokuly.dev.v1.BotService/CreateBot) printf '%s\n' "tokuly.dev.v1.CreateBotResponse" ;;
    tokuly.dev.v1.BotService/GetBot) printf '%s\n' "tokuly.dev.v1.GetBotResponse" ;;
    tokuly.dev.v1.BotService/ListBots) printf '%s\n' "tokuly.dev.v1.ListBotsResponse" ;;
    tokuly.dev.v1.BotService/UpdateBot) printf '%s\n' "tokuly.dev.v1.UpdateBotResponse" ;;
    tokuly.dev.v1.BotService/SetBotDisabled) printf '%s\n' "tokuly.dev.v1.SetBotDisabledResponse" ;;
    tokuly.dev.v1.BotService/DeleteBot) printf '%s\n' "tokuly.dev.v1.DeleteBotResponse" ;;
    tokuly.dev.v1.BotService/CreateBotToken) printf '%s\n' "tokuly.dev.v1.CreateBotTokenResponse" ;;
    tokuly.dev.v1.BotService/ListBotTokens) printf '%s\n' "tokuly.dev.v1.ListBotTokensResponse" ;;
    tokuly.dev.v1.BotService/RevokeBotToken) printf '%s\n' "tokuly.dev.v1.RevokeBotTokenResponse" ;;
    tokuly.dev.v1.BotService/OfferBotTransfer) printf '%s\n' "tokuly.dev.v1.OfferBotTransferResponse" ;;
    tokuly.dev.v1.BotService/ListBotTransfers) printf '%s\n' "tokuly.dev.v1.ListBotTransfersResponse" ;;
    tokuly.dev.v1.BotService/AcceptBotTransfer) printf '%s\n' "tokuly.dev.v1.AcceptBotTransferResponse" ;;
    tokuly.dev.v1.BotService/CancelBotTransfer) printf '%s\n' "tokuly.dev.v1.CancelBotTransferResponse" ;;
    tokuly.dev.v1.MiniAppReviewService/ListMiniAppReviews) printf '%s\n' "tokuly.dev.v1.ListMiniAppReviewsResponse" ;;
    tokuly.dev.v1.MiniAppReviewService/ReviewMiniApp) printf '%s\n' "tokuly.dev.v1.ReviewMiniAppResponse" ;;
    tokuly.dev.v1.MiniAppService/ListMiniAppScopes) printf '%s\n' "tokuly.dev.v1.ListMiniAppScopesResponse" ;;
    tokuly.dev.v1.MiniAppService/GetMiniAppReview) printf '%s\n' "tokuly.dev.v1.GetMiniAppReviewResponse" ;;
    tokuly.dev.v1.MiniAppService/SetMiniAppManifest) printf '%s\n' "tokuly.dev.v1.SetMiniAppManifestResponse" ;;
    tokuly.dev.v1.MiniAppService/SubmitMiniApp) printf '%s\n' "tokuly.dev.v1.SubmitMiniAppResponse" ;;
    tokuly.dev.v1.MiniAppService/DeleteMiniApp) printf '%s\n' "tokuly.dev.v1.DeleteMiniAppResponse" ;;
    tokuly.dev.v1.MiniAppService/GetMiniApp) printf '%s\n' "tokuly.dev.v1.GetMiniAppResponse" ;;
    tokuly.dev.v1.MiniAppService/ListMiniApps) printf '%s\n' "tokuly.dev.v1.ListMiniAppsResponse" ;;
    tokuly.dev.v1.MiniAppService/GrantMiniApp) printf '%s\n' "tokuly.dev.v1.GrantMiniAppResponse" ;;
    tokuly.dev.v1.MiniAppService/RevokeMiniAppGrant) printf '%s\n' "tokuly.dev.v1.RevokeMiniAppGrantResponse" ;;
    tokuly.dev.v1.MiniAppService/GetMiniAppPeople) printf '%s\n' "tokuly.dev.v1.GetMiniAppPeopleResponse" ;;
    tokuly.dev.v1.MiniAppService/CheckMiniAppFriends) printf '%s\n' "tokuly.dev.v1.CheckMiniAppFriendsResponse" ;;
    tokuly.dev.v1.MiniAppService/StartMiniAppSignIn) printf '%s\n' "tokuly.dev.v1.StartMiniAppSignInResponse" ;;
    tokuly.dev.v1.ReferenceService/ListServices) printf '%s\n' "tokuly.dev.v1.ListServicesResponse" ;;
    tokuly.dev.v1.ReferenceService/GetMethod) printf '%s\n' "tokuly.dev.v1.GetMethodResponse" ;;
    tokuly.dev.v1.TokenService/ListScopes) printf '%s\n' "tokuly.dev.v1.ListScopesResponse" ;;
    tokuly.dev.v1.TokenService/CreateToken) printf '%s\n' "tokuly.dev.v1.CreateTokenResponse" ;;
    tokuly.dev.v1.TokenService/ListTokens) printf '%s\n' "tokuly.dev.v1.ListTokensResponse" ;;
    tokuly.dev.v1.TokenService/RevokeToken) printf '%s\n' "tokuly.dev.v1.RevokeTokenResponse" ;;
    tokuly.dev.v1.TokenService/GetCurrentToken) printf '%s\n' "tokuly.dev.v1.GetCurrentTokenResponse" ;;
    tokuly.dev.v1.UsageService/GetUsage) printf '%s\n' "tokuly.dev.v1.GetUsageResponse" ;;
    tokuly.dev.v1.WebhookService/ListEventTypes) printf '%s\n' "tokuly.dev.v1.ListEventTypesResponse" ;;
    tokuly.dev.v1.WebhookService/CreateWebhook) printf '%s\n' "tokuly.dev.v1.CreateWebhookResponse" ;;
    tokuly.dev.v1.WebhookService/UpdateWebhook) printf '%s\n' "tokuly.dev.v1.UpdateWebhookResponse" ;;
    tokuly.dev.v1.WebhookService/GetWebhook) printf '%s\n' "tokuly.dev.v1.GetWebhookResponse" ;;
    tokuly.dev.v1.WebhookService/ListWebhooks) printf '%s\n' "tokuly.dev.v1.ListWebhooksResponse" ;;
    tokuly.dev.v1.WebhookService/DeleteWebhook) printf '%s\n' "tokuly.dev.v1.DeleteWebhookResponse" ;;
    tokuly.dev.v1.WebhookService/RotateWebhookSecret) printf '%s\n' "tokuly.dev.v1.RotateWebhookSecretResponse" ;;
    tokuly.dev.v1.WebhookService/PingWebhook) printf '%s\n' "tokuly.dev.v1.PingWebhookResponse" ;;
    tokuly.dev.v1.WebhookService/ListDeliveries) printf '%s\n' "tokuly.dev.v1.ListDeliveriesResponse" ;;
    tokuly.dev.v1.WebhookService/GetDelivery) printf '%s\n' "tokuly.dev.v1.GetDeliveryResponse" ;;
    tokuly.dev.v1.WebhookService/ReplayDelivery) printf '%s\n' "tokuly.dev.v1.ReplayDeliveryResponse" ;;
    tokuly.emoji.v1.EmojiAdminService/ListReviewQueue) printf '%s\n' "tokuly.emoji.v1.ListReviewQueueResponse" ;;
    tokuly.emoji.v1.EmojiAdminService/ApproveEmoji) printf '%s\n' "tokuly.emoji.v1.ApproveEmojiResponse" ;;
    tokuly.emoji.v1.EmojiAdminService/RejectEmoji) printf '%s\n' "tokuly.emoji.v1.RejectEmojiResponse" ;;
    tokuly.emoji.v1.EmojiAdminService/ListEmoji) printf '%s\n' "tokuly.emoji.v1.ListEmojiResponse" ;;
    tokuly.emoji.v1.EmojiAdminService/AddEmoji) printf '%s\n' "tokuly.emoji.v1.AddEmojiResponse" ;;
    tokuly.emoji.v1.EmojiAdminService/UpdateEmoji) printf '%s\n' "tokuly.emoji.v1.UpdateEmojiResponse" ;;
    tokuly.emoji.v1.EmojiAdminService/DisableEmoji) printf '%s\n' "tokuly.emoji.v1.DisableEmojiResponse" ;;
    tokuly.emoji.v1.EmojiAdminService/EnableEmoji) printf '%s\n' "tokuly.emoji.v1.EnableEmojiResponse" ;;
    tokuly.emoji.v1.EmojiAdminService/DeleteEmoji) printf '%s\n' "tokuly.emoji.v1.DeleteEmojiResponse" ;;
    tokuly.emoji.v1.EmojiAdminService/BulkUpdateEmoji) printf '%s\n' "tokuly.emoji.v1.BulkUpdateEmojiResponse" ;;
    tokuly.emoji.v1.EmojiAdminService/BulkDeleteEmoji) printf '%s\n' "tokuly.emoji.v1.BulkDeleteEmojiResponse" ;;
    tokuly.emoji.v1.EmojiAdminService/SetSubmitterTrusted) printf '%s\n' "tokuly.emoji.v1.SetSubmitterTrustedResponse" ;;
    tokuly.emoji.v1.EmojiAdminService/ListTrustedSubmitters) printf '%s\n' "tokuly.emoji.v1.ListTrustedSubmittersResponse" ;;
    tokuly.emoji.v1.EmojiAdminService/CreateCategory) printf '%s\n' "tokuly.emoji.v1.CreateCategoryResponse" ;;
    tokuly.emoji.v1.EmojiAdminService/RenameCategory) printf '%s\n' "tokuly.emoji.v1.RenameCategoryResponse" ;;
    tokuly.emoji.v1.EmojiAdminService/ReorderCategories) printf '%s\n' "tokuly.emoji.v1.ReorderCategoriesResponse" ;;
    tokuly.emoji.v1.EmojiAdminService/DeleteCategory) printf '%s\n' "tokuly.emoji.v1.DeleteCategoryResponse" ;;
    tokuly.emoji.v1.EmojiAdminService/StartImport) printf '%s\n' "tokuly.emoji.v1.StartImportResponse" ;;
    tokuly.emoji.v1.EmojiAdminService/GetImport) printf '%s\n' "tokuly.emoji.v1.GetImportResponse" ;;
    tokuly.emoji.v1.EmojiAdminService/ListImports) printf '%s\n' "tokuly.emoji.v1.ListImportsResponse" ;;
    tokuly.emoji.v1.EmojiAdminService/StartExport) printf '%s\n' "tokuly.emoji.v1.StartExportResponse" ;;
    tokuly.emoji.v1.EmojiAdminService/GetExport) printf '%s\n' "tokuly.emoji.v1.GetExportResponse" ;;
    tokuly.emoji.v1.EmojiAdminService/ListExports) printf '%s\n' "tokuly.emoji.v1.ListExportsResponse" ;;
    tokuly.emoji.v1.EmojiService/GetCatalog) printf '%s\n' "tokuly.emoji.v1.GetCatalogResponse" ;;
    tokuly.emoji.v1.EmojiService/GetCatalogChanges) printf '%s\n' "tokuly.emoji.v1.GetCatalogChangesResponse" ;;
    tokuly.emoji.v1.EmojiService/SearchEmoji) printf '%s\n' "tokuly.emoji.v1.SearchEmojiResponse" ;;
    tokuly.emoji.v1.EmojiService/ListPopularEmoji) printf '%s\n' "tokuly.emoji.v1.ListPopularEmojiResponse" ;;
    tokuly.emoji.v1.EmojiService/ListNewestEmoji) printf '%s\n' "tokuly.emoji.v1.ListNewestEmojiResponse" ;;
    tokuly.emoji.v1.EmojiService/GetEmoji) printf '%s\n' "tokuly.emoji.v1.GetEmojiResponse" ;;
    tokuly.emoji.v1.EmojiService/ListCategories) printf '%s\n' "tokuly.emoji.v1.ListCategoriesResponse" ;;
    tokuly.emoji.v1.EmojiService/ListAuthorEmoji) printf '%s\n' "tokuly.emoji.v1.ListAuthorEmojiResponse" ;;
    tokuly.emoji.v1.EmojiService/GetDeck) printf '%s\n' "tokuly.emoji.v1.GetDeckResponse" ;;
    tokuly.emoji.v1.EmojiService/SetDeck) printf '%s\n' "tokuly.emoji.v1.SetDeckResponse" ;;
    tokuly.emoji.v1.EmojiService/ResetDeck) printf '%s\n' "tokuly.emoji.v1.ResetDeckResponse" ;;
    tokuly.emoji.v1.EmojiService/RecordUse) printf '%s\n' "tokuly.emoji.v1.RecordUseResponse" ;;
    tokuly.emoji.v1.EmojiService/ListRecentEmoji) printf '%s\n' "tokuly.emoji.v1.ListRecentEmojiResponse" ;;
    tokuly.emoji.v1.EmojiService/ClearRecentEmoji) printf '%s\n' "tokuly.emoji.v1.ClearRecentEmojiResponse" ;;
    tokuly.emoji.v1.EmojiSubmissionService/GetSubmitterProfile) printf '%s\n' "tokuly.emoji.v1.GetSubmitterProfileResponse" ;;
    tokuly.emoji.v1.EmojiSubmissionService/CheckName) printf '%s\n' "tokuly.emoji.v1.CheckNameResponse" ;;
    tokuly.emoji.v1.EmojiSubmissionService/SubmitEmoji) printf '%s\n' "tokuly.emoji.v1.SubmitEmojiResponse" ;;
    tokuly.emoji.v1.EmojiSubmissionService/UpdateSubmission) printf '%s\n' "tokuly.emoji.v1.UpdateSubmissionResponse" ;;
    tokuly.emoji.v1.EmojiSubmissionService/WithdrawSubmission) printf '%s\n' "tokuly.emoji.v1.WithdrawSubmissionResponse" ;;
    tokuly.emoji.v1.EmojiSubmissionService/ListMySubmissions) printf '%s\n' "tokuly.emoji.v1.ListMySubmissionsResponse" ;;
    tokuly.engagement.v1.BookmarkService/AddBookmark) printf '%s\n' "tokuly.engagement.v1.AddBookmarkResponse" ;;
    tokuly.engagement.v1.BookmarkService/RemoveBookmark) printf '%s\n' "tokuly.engagement.v1.RemoveBookmarkResponse" ;;
    tokuly.engagement.v1.BookmarkService/ListBookmarks) printf '%s\n' "tokuly.engagement.v1.ListBookmarksResponse" ;;
    tokuly.engagement.v1.BookmarkService/ListCollections) printf '%s\n' "tokuly.engagement.v1.ListCollectionsResponse" ;;
    tokuly.engagement.v1.BookmarkService/CreateCollection) printf '%s\n' "tokuly.engagement.v1.CreateCollectionResponse" ;;
    tokuly.engagement.v1.BookmarkService/UpdateCollection) printf '%s\n' "tokuly.engagement.v1.UpdateCollectionResponse" ;;
    tokuly.engagement.v1.BookmarkService/DeleteCollection) printf '%s\n' "tokuly.engagement.v1.DeleteCollectionResponse" ;;
    tokuly.engagement.v1.CommentModerationService/ListReceivedComments) printf '%s\n' "tokuly.engagement.v1.ListReceivedCommentsResponse" ;;
    tokuly.engagement.v1.CommentModerationService/ApproveComment) printf '%s\n' "tokuly.engagement.v1.ApproveCommentResponse" ;;
    tokuly.engagement.v1.CommentModerationService/HideComment) printf '%s\n' "tokuly.engagement.v1.HideCommentResponse" ;;
    tokuly.engagement.v1.CommentModerationService/GetModerationSettings) printf '%s\n' "tokuly.engagement.v1.GetModerationSettingsResponse" ;;
    tokuly.engagement.v1.CommentModerationService/UpdateModerationSettings) printf '%s\n' "tokuly.engagement.v1.UpdateModerationSettingsResponse" ;;
    tokuly.engagement.v1.CommentModerationService/BlockCommenter) printf '%s\n' "tokuly.engagement.v1.BlockCommenterResponse" ;;
    tokuly.engagement.v1.CommentModerationService/UnblockCommenter) printf '%s\n' "tokuly.engagement.v1.UnblockCommenterResponse" ;;
    tokuly.engagement.v1.CommentModerationService/ListBlockedCommenters) printf '%s\n' "tokuly.engagement.v1.ListBlockedCommentersResponse" ;;
    tokuly.engagement.v1.CommentService/ListComments) printf '%s\n' "tokuly.engagement.v1.ListCommentsResponse" ;;
    tokuly.engagement.v1.CommentService/ListReplies) printf '%s\n' "tokuly.engagement.v1.ListRepliesResponse" ;;
    tokuly.engagement.v1.CommentService/GetComment) printf '%s\n' "tokuly.engagement.v1.GetCommentResponse" ;;
    tokuly.engagement.v1.CommentService/CreateComment) printf '%s\n' "tokuly.engagement.v1.CreateCommentResponse" ;;
    tokuly.engagement.v1.CommentService/UpdateComment) printf '%s\n' "tokuly.engagement.v1.UpdateCommentResponse" ;;
    tokuly.engagement.v1.CommentService/DeleteComment) printf '%s\n' "tokuly.engagement.v1.DeleteCommentResponse" ;;
    tokuly.engagement.v1.CommentService/PinComment) printf '%s\n' "tokuly.engagement.v1.PinCommentResponse" ;;
    tokuly.engagement.v1.CommentService/UnpinComment) printf '%s\n' "tokuly.engagement.v1.UnpinCommentResponse" ;;
    tokuly.engagement.v1.CommentService/SetCommentHeart) printf '%s\n' "tokuly.engagement.v1.SetCommentHeartResponse" ;;
    tokuly.engagement.v1.CommentService/ListMyComments) printf '%s\n' "tokuly.engagement.v1.ListMyCommentsResponse" ;;
    tokuly.engagement.v1.EngagementService/GetEngagement) printf '%s\n' "tokuly.engagement.v1.GetEngagementResponse" ;;
    tokuly.engagement.v1.EngagementService/BatchGetEngagement) printf '%s\n' "tokuly.engagement.v1.BatchGetEngagementResponse" ;;
    tokuly.engagement.v1.EngagementService/RecordShare) printf '%s\n' "tokuly.engagement.v1.RecordShareResponse" ;;
    tokuly.engagement.v1.EngagementService/GetShareStats) printf '%s\n' "tokuly.engagement.v1.GetShareStatsResponse" ;;
    tokuly.engagement.v1.ReactionService/SetReaction) printf '%s\n' "tokuly.engagement.v1.SetReactionResponse" ;;
    tokuly.engagement.v1.ReactionService/RemoveReaction) printf '%s\n' "tokuly.engagement.v1.RemoveReactionResponse" ;;
    tokuly.engagement.v1.ReactionService/ListReactions) printf '%s\n' "tokuly.engagement.v1.ListReactionsResponse" ;;
    tokuly.engagement.v1.ReactionService/ListMyReactions) printf '%s\n' "tokuly.engagement.v1.ListMyReactionsResponse" ;;
    tokuly.engagement.v1.ReactionService/GetReactionSettings) printf '%s\n' "tokuly.engagement.v1.GetReactionSettingsResponse" ;;
    tokuly.engagement.v1.ReactionService/UpdateReactionSettings) printf '%s\n' "tokuly.engagement.v1.UpdateReactionSettingsResponse" ;;
    tokuly.engagement.v1.ReportService/CreateReport) printf '%s\n' "tokuly.engagement.v1.CreateReportResponse" ;;
    tokuly.engagement.v1.ReportService/ListMyReports) printf '%s\n' "tokuly.engagement.v1.ListMyReportsResponse" ;;
    tokuly.federation.v1.FederationAdminService/ListInstances) printf '%s\n' "tokuly.federation.v1.ListInstancesResponse" ;;
    tokuly.federation.v1.FederationAdminService/SetInstancePolicy) printf '%s\n' "tokuly.federation.v1.SetInstancePolicyResponse" ;;
    tokuly.federation.v1.FederationAdminService/ListInstanceActions) printf '%s\n' "tokuly.federation.v1.ListInstanceActionsResponse" ;;
    tokuly.federation.v1.FederationService/GetFederationSettings) printf '%s\n' "tokuly.federation.v1.GetFederationSettingsResponse" ;;
    tokuly.federation.v1.FederationService/UpdateFederationSettings) printf '%s\n' "tokuly.federation.v1.UpdateFederationSettingsResponse" ;;
    tokuly.federation.v1.FederationService/RotateFederationKey) printf '%s\n' "tokuly.federation.v1.RotateFederationKeyResponse" ;;
    tokuly.federation.v1.FederationService/ListRemoteFollowers) printf '%s\n' "tokuly.federation.v1.ListRemoteFollowersResponse" ;;
    tokuly.federation.v1.FederationService/RemoveRemoteFollower) printf '%s\n' "tokuly.federation.v1.RemoveRemoteFollowerResponse" ;;
    tokuly.federation.v1.FederationService/LookUpRemoteAccount) printf '%s\n' "tokuly.federation.v1.LookUpRemoteAccountResponse" ;;
    tokuly.federation.v1.FederationService/FollowRemoteAccount) printf '%s\n' "tokuly.federation.v1.FollowRemoteAccountResponse" ;;
    tokuly.federation.v1.FederationService/UnfollowRemoteAccount) printf '%s\n' "tokuly.federation.v1.UnfollowRemoteAccountResponse" ;;
    tokuly.federation.v1.FederationService/ListRemoteFollowing) printf '%s\n' "tokuly.federation.v1.ListRemoteFollowingResponse" ;;
    tokuly.federation.v1.FederationService/BlockRemoteAccount) printf '%s\n' "tokuly.federation.v1.BlockRemoteAccountResponse" ;;
    tokuly.federation.v1.FederationService/UnblockRemoteAccount) printf '%s\n' "tokuly.federation.v1.UnblockRemoteAccountResponse" ;;
    tokuly.federation.v1.FederationService/HideRemoteServer) printf '%s\n' "tokuly.federation.v1.HideRemoteServerResponse" ;;
    tokuly.federation.v1.FederationService/UnhideRemoteServer) printf '%s\n' "tokuly.federation.v1.UnhideRemoteServerResponse" ;;
    tokuly.federation.v1.FederationService/ListHiddenRemoteServers) printf '%s\n' "tokuly.federation.v1.ListHiddenRemoteServersResponse" ;;
    tokuly.feed.v1.ActivityService/ListMyActivity) printf '%s\n' "tokuly.feed.v1.ListMyActivityResponse" ;;
    tokuly.feed.v1.ActivityService/DeleteActivity) printf '%s\n' "tokuly.feed.v1.DeleteActivityResponse" ;;
    tokuly.feed.v1.ActivityService/ClearActivity) printf '%s\n' "tokuly.feed.v1.ClearActivityResponse" ;;
    tokuly.feed.v1.ActivityService/ListUserActivity) printf '%s\n' "tokuly.feed.v1.ListUserActivityResponse" ;;
    tokuly.feed.v1.ActivityService/ListFriendsActivity) printf '%s\n' "tokuly.feed.v1.ListFriendsActivityResponse" ;;
    tokuly.feed.v1.ActivityService/GetActivityPreferences) printf '%s\n' "tokuly.feed.v1.GetActivityPreferencesResponse" ;;
    tokuly.feed.v1.ActivityService/SetActivityKindVisibility) printf '%s\n' "tokuly.feed.v1.SetActivityKindVisibilityResponse" ;;
    tokuly.feed.v1.HomeFeedService/ListHomeFeed) printf '%s\n' "tokuly.feed.v1.ListHomeFeedResponse" ;;
    tokuly.feed.v1.MapStoryService/ListMapStories) printf '%s\n' "tokuly.feed.v1.ListMapStoriesResponse" ;;
    tokuly.feed.v1.MapStoryService/GetMapStoryTray) printf '%s\n' "tokuly.feed.v1.GetMapStoryTrayResponse" ;;
    tokuly.feed.v1.MapStoryService/MarkMapStorySeen) printf '%s\n' "tokuly.feed.v1.MarkMapStorySeenResponse" ;;
    tokuly.feed.v1.NewsAdminService/ListManagedNewsSources) printf '%s\n' "tokuly.feed.v1.ListManagedNewsSourcesResponse" ;;
    tokuly.feed.v1.NewsAdminService/CreateNewsSource) printf '%s\n' "tokuly.feed.v1.CreateNewsSourceResponse" ;;
    tokuly.feed.v1.NewsAdminService/UpdateNewsSource) printf '%s\n' "tokuly.feed.v1.UpdateNewsSourceResponse" ;;
    tokuly.feed.v1.NewsAdminService/DeleteNewsSource) printf '%s\n' "tokuly.feed.v1.DeleteNewsSourceResponse" ;;
    tokuly.feed.v1.NewsAdminService/RefreshNewsSources) printf '%s\n' "tokuly.feed.v1.RefreshNewsSourcesResponse" ;;
    tokuly.feed.v1.NewsAdminService/RemoveNewsArticle) printf '%s\n' "tokuly.feed.v1.RemoveNewsArticleResponse" ;;
    tokuly.feed.v1.NewsService/ListNews) printf '%s\n' "tokuly.feed.v1.ListNewsResponse" ;;
    tokuly.feed.v1.NewsService/GetNewsArticle) printf '%s\n' "tokuly.feed.v1.GetNewsArticleResponse" ;;
    tokuly.feed.v1.NewsService/RecordNewsClick) printf '%s\n' "tokuly.feed.v1.RecordNewsClickResponse" ;;
    tokuly.feed.v1.NewsService/SendNewsFeedback) printf '%s\n' "tokuly.feed.v1.SendNewsFeedbackResponse" ;;
    tokuly.feed.v1.NewsService/ListNewsTags) printf '%s\n' "tokuly.feed.v1.ListNewsTagsResponse" ;;
    tokuly.feed.v1.NewsService/ResetNewsInterests) printf '%s\n' "tokuly.feed.v1.ResetNewsInterestsResponse" ;;
    tokuly.feed.v1.NewsService/ListNewsSources) printf '%s\n' "tokuly.feed.v1.ListNewsSourcesResponse" ;;
    tokuly.feed.v1.NewsService/GetNewsTrainingConsent) printf '%s\n' "tokuly.feed.v1.GetNewsTrainingConsentResponse" ;;
    tokuly.feed.v1.NewsService/SetNewsTrainingConsent) printf '%s\n' "tokuly.feed.v1.SetNewsTrainingConsentResponse" ;;
    tokuly.feed.v1.RecapService/GetRecap) printf '%s\n' "tokuly.feed.v1.GetRecapResponse" ;;
    tokuly.geo.v1.FootprintService/GetCells) printf '%s\n' "tokuly.geo.v1.GetCellsResponse" ;;
    tokuly.geo.v1.FootprintService/GetStats) printf '%s\n' "tokuly.geo.v1.GetFootprintStatsResponse" ;;
    tokuly.geo.v1.FootprintService/GetLeaderboard) printf '%s\n' "tokuly.geo.v1.GetLeaderboardResponse" ;;
    tokuly.geo.v1.FootprintService/GetRecap) printf '%s\n' "tokuly.geo.v1.GetRecapResponse" ;;
    tokuly.geo.v1.HistoryService/ListVisits) printf '%s\n' "tokuly.geo.v1.ListVisitsResponse" ;;
    tokuly.geo.v1.HistoryService/ListActiveDays) printf '%s\n' "tokuly.geo.v1.ListActiveDaysResponse" ;;
    tokuly.geo.v1.HistoryService/GetDay) printf '%s\n' "tokuly.geo.v1.GetDayResponse" ;;
    tokuly.geo.v1.HistoryService/GetRoute) printf '%s\n' "tokuly.geo.v1.GetRouteResponse" ;;
    tokuly.geo.v1.HistoryService/SetDayMemo) printf '%s\n' "tokuly.geo.v1.SetDayMemoResponse" ;;
    tokuly.geo.v1.HistoryService/ListNights) printf '%s\n' "tokuly.geo.v1.ListNightsResponse" ;;
    tokuly.geo.v1.HistoryService/GetStats) printf '%s\n' "tokuly.geo.v1.GetStatsResponse" ;;
    tokuly.geo.v1.HistoryService/DeleteHistory) printf '%s\n' "tokuly.geo.v1.DeleteHistoryResponse" ;;
    tokuly.geo.v1.ImportService/StartImport) printf '%s\n' "tokuly.geo.v1.StartImportResponse" ;;
    tokuly.geo.v1.ImportService/GetImport) printf '%s\n' "tokuly.geo.v1.GetImportResponse" ;;
    tokuly.geo.v1.ImportService/ListImports) printf '%s\n' "tokuly.geo.v1.ListImportsResponse" ;;
    tokuly.geo.v1.ImportService/SetImportShared) printf '%s\n' "tokuly.geo.v1.SetImportSharedResponse" ;;
    tokuly.geo.v1.ImportService/CancelImport) printf '%s\n' "tokuly.geo.v1.CancelImportResponse" ;;
    tokuly.geo.v1.ImportService/UndoImport) printf '%s\n' "tokuly.geo.v1.UndoImportResponse" ;;
    tokuly.geo.v1.LocationService/ReportLocations) printf '%s\n' "tokuly.geo.v1.ReportLocationsResponse" ;;
    tokuly.geo.v1.LocationService/StopSharing) printf '%s\n' "tokuly.geo.v1.StopSharingResponse" ;;
    tokuly.geo.v1.LocationService/ListFriendLocations) printf '%s\n' "tokuly.geo.v1.ListFriendLocationsResponse" ;;
    tokuly.geo.v1.LocationService/WatchFriendLocations) printf '%s\n' "tokuly.geo.v1.WatchFriendLocationsResponse" ;;
    tokuly.geo.v1.LocationService/GetMyLocation) printf '%s\n' "tokuly.geo.v1.GetMyLocationResponse" ;;
    tokuly.geo.v1.LocationService/GetGhostSettings) printf '%s\n' "tokuly.geo.v1.GetGhostSettingsResponse" ;;
    tokuly.geo.v1.LocationService/SetGhostMode) printf '%s\n' "tokuly.geo.v1.SetGhostModeResponse" ;;
    tokuly.geo.v1.LocationService/ListGatherings) printf '%s\n' "tokuly.geo.v1.ListGatheringsResponse" ;;
    tokuly.geo.v1.LocationService/CreateLiveShare) printf '%s\n' "tokuly.geo.v1.CreateLiveShareResponse" ;;
    tokuly.geo.v1.LocationService/ListLiveShares) printf '%s\n' "tokuly.geo.v1.ListLiveSharesResponse" ;;
    tokuly.geo.v1.LocationService/RevokeLiveShare) printf '%s\n' "tokuly.geo.v1.RevokeLiveShareResponse" ;;
    tokuly.geo.v1.LocationService/GetLiveShare) printf '%s\n' "tokuly.geo.v1.GetLiveShareResponse" ;;
    tokuly.geo.v1.LocationService/WatchLiveShare) printf '%s\n' "tokuly.geo.v1.WatchLiveShareResponse" ;;
    tokuly.geo.v1.PlaceService/ListMyPlaces) printf '%s\n' "tokuly.geo.v1.ListMyPlacesResponse" ;;
    tokuly.geo.v1.PlaceService/CreatePlace) printf '%s\n' "tokuly.geo.v1.CreatePlaceResponse" ;;
    tokuly.geo.v1.PlaceService/UpdatePlace) printf '%s\n' "tokuly.geo.v1.UpdatePlaceResponse" ;;
    tokuly.geo.v1.PlaceService/DeletePlace) printf '%s\n' "tokuly.geo.v1.DeletePlaceResponse" ;;
    tokuly.geo.v1.PlaceService/GetPlace) printf '%s\n' "tokuly.geo.v1.GetPlaceResponse" ;;
    tokuly.geo.v1.PlaceService/SearchPlaces) printf '%s\n' "tokuly.geo.v1.SearchPlacesResponse" ;;
    tokuly.geo.v1.PlaceService/ListPlaceSuggestions) printf '%s\n' "tokuly.geo.v1.ListPlaceSuggestionsResponse" ;;
    tokuly.geo.v1.PlaceService/DismissPlaceSuggestion) printf '%s\n' "tokuly.geo.v1.DismissPlaceSuggestionResponse" ;;
    tokuly.geo.v1.PlaceService/SavePlace) printf '%s\n' "tokuly.geo.v1.SavePlaceResponse" ;;
    tokuly.geo.v1.PlaceService/UnsavePlace) printf '%s\n' "tokuly.geo.v1.UnsavePlaceResponse" ;;
    tokuly.geo.v1.PlaceService/ListSavedPlaces) printf '%s\n' "tokuly.geo.v1.ListSavedPlacesResponse" ;;
    tokuly.geo.v1.PlaceService/ReverseGeocode) printf '%s\n' "tokuly.geo.v1.ReverseGeocodeResponse" ;;
    tokuly.geo.v1.PlaceService/CheckIn) printf '%s\n' "tokuly.geo.v1.CheckInResponse" ;;
    tokuly.geo.v1.SafetyService/CreatePlaceAlert) printf '%s\n' "tokuly.geo.v1.CreatePlaceAlertResponse" ;;
    tokuly.geo.v1.SafetyService/RespondPlaceAlert) printf '%s\n' "tokuly.geo.v1.RespondPlaceAlertResponse" ;;
    tokuly.geo.v1.SafetyService/ListPlaceAlerts) printf '%s\n' "tokuly.geo.v1.ListPlaceAlertsResponse" ;;
    tokuly.geo.v1.SafetyService/DeletePlaceAlert) printf '%s\n' "tokuly.geo.v1.DeletePlaceAlertResponse" ;;
    tokuly.geo.v1.SafetyService/TriggerSos) printf '%s\n' "tokuly.geo.v1.TriggerSosResponse" ;;
    tokuly.geo.v1.SafetyService/ResolveSos) printf '%s\n' "tokuly.geo.v1.ResolveSosResponse" ;;
    tokuly.geo.v1.SafetyService/GetActiveSos) printf '%s\n' "tokuly.geo.v1.GetActiveSosResponse" ;;
    tokuly.geo.v1.TripService/StartTrip) printf '%s\n' "tokuly.geo.v1.StartTripResponse" ;;
    tokuly.geo.v1.TripService/EndTrip) printf '%s\n' "tokuly.geo.v1.EndTripResponse" ;;
    tokuly.geo.v1.TripService/GetTrip) printf '%s\n' "tokuly.geo.v1.GetTripResponse" ;;
    tokuly.geo.v1.TripService/ListActiveTrips) printf '%s\n' "tokuly.geo.v1.ListActiveTripsResponse" ;;
    tokuly.geo.v1.TripService/GetDirections) printf '%s\n' "tokuly.geo.v1.GetDirectionsResponse" ;;
    tokuly.identity.v1.AccountService/GetMe) printf '%s\n' "tokuly.identity.v1.GetMeResponse" ;;
    tokuly.identity.v1.AccountService/UpdateProfile) printf '%s\n' "tokuly.identity.v1.UpdateProfileResponse" ;;
    tokuly.identity.v1.AccountService/SetStatus) printf '%s\n' "tokuly.identity.v1.SetStatusResponse" ;;
    tokuly.identity.v1.AccountService/GetSettings) printf '%s\n' "tokuly.identity.v1.GetSettingsResponse" ;;
    tokuly.identity.v1.AccountService/UpdateSettings) printf '%s\n' "tokuly.identity.v1.UpdateSettingsResponse" ;;
    tokuly.identity.v1.AccountService/SetBirthdate) printf '%s\n' "tokuly.identity.v1.SetBirthdateResponse" ;;
    tokuly.identity.v1.AccountService/ChangePassword) printf '%s\n' "tokuly.identity.v1.ChangePasswordResponse" ;;
    tokuly.identity.v1.AccountService/ChangeEmail) printf '%s\n' "tokuly.identity.v1.ChangeEmailResponse" ;;
    tokuly.identity.v1.AccountService/ListSessions) printf '%s\n' "tokuly.identity.v1.ListSessionsResponse" ;;
    tokuly.identity.v1.AccountService/RevokeSession) printf '%s\n' "tokuly.identity.v1.RevokeSessionResponse" ;;
    tokuly.identity.v1.AccountService/ListPasskeys) printf '%s\n' "tokuly.identity.v1.ListPasskeysResponse" ;;
    tokuly.identity.v1.AccountService/DeletePasskey) printf '%s\n' "tokuly.identity.v1.DeletePasskeyResponse" ;;
    tokuly.identity.v1.AccountService/BeginTotpSetup) printf '%s\n' "tokuly.identity.v1.BeginTotpSetupResponse" ;;
    tokuly.identity.v1.AccountService/EnableTotp) printf '%s\n' "tokuly.identity.v1.EnableTotpResponse" ;;
    tokuly.identity.v1.AccountService/DisableTotp) printf '%s\n' "tokuly.identity.v1.DisableTotpResponse" ;;
    tokuly.identity.v1.AccountService/ListSecurityEvents) printf '%s\n' "tokuly.identity.v1.ListSecurityEventsResponse" ;;
    tokuly.identity.v1.AccountService/RequestAccountDeletion) printf '%s\n' "tokuly.identity.v1.RequestAccountDeletionResponse" ;;
    tokuly.identity.v1.AccountService/CancelAccountDeletion) printf '%s\n' "tokuly.identity.v1.CancelAccountDeletionResponse" ;;
    tokuly.identity.v1.AccountService/RequestDataExport) printf '%s\n' "tokuly.identity.v1.RequestDataExportResponse" ;;
    tokuly.identity.v1.AccountService/ListDataExports) printf '%s\n' "tokuly.identity.v1.ListDataExportsResponse" ;;
    tokuly.identity.v1.AccountService/ListConnections) printf '%s\n' "tokuly.identity.v1.ListConnectionsResponse" ;;
    tokuly.identity.v1.AccountService/BeginConnection) printf '%s\n' "tokuly.identity.v1.BeginConnectionResponse" ;;
    tokuly.identity.v1.AccountService/FinishConnection) printf '%s\n' "tokuly.identity.v1.FinishConnectionResponse" ;;
    tokuly.identity.v1.AccountService/DeleteConnection) printf '%s\n' "tokuly.identity.v1.DeleteConnectionResponse" ;;
    tokuly.identity.v1.AccountService/UpdateProfileExtras) printf '%s\n' "tokuly.identity.v1.UpdateProfileExtrasResponse" ;;
    tokuly.identity.v1.AccountService/PinSong) printf '%s\n' "tokuly.identity.v1.PinSongResponse" ;;
    tokuly.identity.v1.AccountService/RecheckProfileLinks) printf '%s\n' "tokuly.identity.v1.RecheckProfileLinksResponse" ;;
    tokuly.identity.v1.AuthService/SignUp) printf '%s\n' "tokuly.identity.v1.AuthResponse" ;;
    tokuly.identity.v1.AuthService/SignIn) printf '%s\n' "tokuly.identity.v1.AuthResponse" ;;
    tokuly.identity.v1.AuthService/RefreshToken) printf '%s\n' "tokuly.identity.v1.AuthResponse" ;;
    tokuly.identity.v1.AuthService/SignOut) printf '%s\n' "tokuly.identity.v1.SignOutResponse" ;;
    tokuly.identity.v1.AuthService/CheckHandle) printf '%s\n' "tokuly.identity.v1.CheckHandleResponse" ;;
    tokuly.identity.v1.AuthService/GetAuthCapabilities) printf '%s\n' "tokuly.identity.v1.GetAuthCapabilitiesResponse" ;;
    tokuly.identity.v1.AuthService/BeginPasskeyRegistration) printf '%s\n' "tokuly.identity.v1.BeginPasskeyRegistrationResponse" ;;
    tokuly.identity.v1.AuthService/FinishPasskeyRegistration) printf '%s\n' "tokuly.identity.v1.FinishPasskeyRegistrationResponse" ;;
    tokuly.identity.v1.AuthService/BeginPasskeySignIn) printf '%s\n' "tokuly.identity.v1.BeginPasskeySignInResponse" ;;
    tokuly.identity.v1.AuthService/FinishPasskeySignIn) printf '%s\n' "tokuly.identity.v1.AuthResponse" ;;
    tokuly.identity.v1.AuthService/RequestEmailVerification) printf '%s\n' "tokuly.identity.v1.RequestEmailVerificationResponse" ;;
    tokuly.identity.v1.AuthService/VerifyEmail) printf '%s\n' "tokuly.identity.v1.VerifyEmailResponse" ;;
    tokuly.identity.v1.AuthService/RequestPasswordReset) printf '%s\n' "tokuly.identity.v1.RequestPasswordResetResponse" ;;
    tokuly.identity.v1.AuthService/ResetPassword) printf '%s\n' "tokuly.identity.v1.ResetPasswordResponse" ;;
    tokuly.identity.v1.AuthService/StartDeviceLogin) printf '%s\n' "tokuly.identity.v1.StartDeviceLoginResponse" ;;
    tokuly.identity.v1.AuthService/PollDeviceLogin) printf '%s\n' "tokuly.identity.v1.PollDeviceLoginResponse" ;;
    tokuly.identity.v1.AuthService/GetDeviceLogin) printf '%s\n' "tokuly.identity.v1.GetDeviceLoginResponse" ;;
    tokuly.identity.v1.AuthService/ApproveDeviceLogin) printf '%s\n' "tokuly.identity.v1.ApproveDeviceLoginResponse" ;;
    tokuly.identity.v1.AuthService/ListDeviceAccounts) printf '%s\n' "tokuly.identity.v1.ListDeviceAccountsResponse" ;;
    tokuly.identity.v1.AuthService/SwitchAccount) printf '%s\n' "tokuly.identity.v1.AuthResponse" ;;
    tokuly.identity.v1.AuthService/RemoveDeviceAccount) printf '%s\n' "tokuly.identity.v1.RemoveDeviceAccountResponse" ;;
    tokuly.identity.v1.AuthService/CreateWebHandoff) printf '%s\n' "tokuly.identity.v1.CreateWebHandoffResponse" ;;
    tokuly.identity.v1.ProfileService/GetProfile) printf '%s\n' "tokuly.identity.v1.GetProfileResponse" ;;
    tokuly.identity.v1.ProfileService/BatchGetUsers) printf '%s\n' "tokuly.identity.v1.BatchGetUsersResponse" ;;
    tokuly.identity.v1.ProfileService/SearchUsers) printf '%s\n' "tokuly.identity.v1.SearchUsersResponse" ;;
    tokuly.identity.v1.ProfileService/RecordProfileView) printf '%s\n' "tokuly.identity.v1.RecordProfileViewResponse" ;;
    tokuly.identity.v1.ProfileService/GetProfileViews) printf '%s\n' "tokuly.identity.v1.GetProfileViewsResponse" ;;
    tokuly.identity.v1.ProfileService/ListProfilePrompts) printf '%s\n' "tokuly.identity.v1.ListProfilePromptsResponse" ;;
    tokuly.identity.v1.ProfileService/SuggestProfileTags) printf '%s\n' "tokuly.identity.v1.SuggestProfileTagsResponse" ;;
    tokuly.live.v1.ClipService/CreateClip) printf '%s\n' "tokuly.live.v1.CreateClipResponse" ;;
    tokuly.live.v1.ClipService/GetClip) printf '%s\n' "tokuly.live.v1.GetClipResponse" ;;
    tokuly.live.v1.ClipService/UpdateClip) printf '%s\n' "tokuly.live.v1.UpdateClipResponse" ;;
    tokuly.live.v1.ClipService/DeleteClip) printf '%s\n' "tokuly.live.v1.DeleteClipResponse" ;;
    tokuly.live.v1.ClipService/ListClips) printf '%s\n' "tokuly.live.v1.ListClipsResponse" ;;
    tokuly.live.v1.LiveAnalyticsService/GetRealtimeStats) printf '%s\n' "tokuly.live.v1.GetRealtimeStatsResponse" ;;
    tokuly.live.v1.LiveAnalyticsService/GetStreamAnalytics) printf '%s\n' "tokuly.live.v1.GetStreamAnalyticsResponse" ;;
    tokuly.live.v1.LiveAnalyticsService/ListStreamReports) printf '%s\n' "tokuly.live.v1.ListStreamReportsResponse" ;;
    tokuly.live.v1.LiveChatService/SendChatMessage) printf '%s\n' "tokuly.live.v1.SendChatMessageResponse" ;;
    tokuly.live.v1.LiveChatService/ListChatMessages) printf '%s\n' "tokuly.live.v1.ListChatMessagesResponse" ;;
    tokuly.live.v1.LiveChatService/ListChatReplay) printf '%s\n' "tokuly.live.v1.ListChatReplayResponse" ;;
    tokuly.live.v1.LiveChatService/DeleteChatMessage) printf '%s\n' "tokuly.live.v1.DeleteChatMessageResponse" ;;
    tokuly.live.v1.LiveChatService/PinChatMessage) printf '%s\n' "tokuly.live.v1.PinChatMessageResponse" ;;
    tokuly.live.v1.LiveChatService/UnpinChatMessage) printf '%s\n' "tokuly.live.v1.UnpinChatMessageResponse" ;;
    tokuly.live.v1.LiveChatService/UpdateChatSettings) printf '%s\n' "tokuly.live.v1.UpdateChatSettingsResponse" ;;
    tokuly.live.v1.LiveChatService/GetBannedWords) printf '%s\n' "tokuly.live.v1.GetBannedWordsResponse" ;;
    tokuly.live.v1.LiveChatService/SetBannedWords) printf '%s\n' "tokuly.live.v1.SetBannedWordsResponse" ;;
    tokuly.live.v1.LiveChatService/RestrictChatUser) printf '%s\n' "tokuly.live.v1.RestrictChatUserResponse" ;;
    tokuly.live.v1.LiveChatService/UnrestrictChatUser) printf '%s\n' "tokuly.live.v1.UnrestrictChatUserResponse" ;;
    tokuly.live.v1.LiveChatService/ListChatRestrictions) printf '%s\n' "tokuly.live.v1.ListChatRestrictionsResponse" ;;
    tokuly.live.v1.LiveChatService/AddModerator) printf '%s\n' "tokuly.live.v1.AddModeratorResponse" ;;
    tokuly.live.v1.LiveChatService/RemoveModerator) printf '%s\n' "tokuly.live.v1.RemoveModeratorResponse" ;;
    tokuly.live.v1.LiveChatService/ListModerators) printf '%s\n' "tokuly.live.v1.ListModeratorsResponse" ;;
    tokuly.live.v1.LiveGiftService/GetGiftTiers) printf '%s\n' "tokuly.live.v1.GetGiftTiersResponse" ;;
    tokuly.live.v1.LiveGiftService/SendGift) printf '%s\n' "tokuly.live.v1.SendGiftResponse" ;;
    tokuly.live.v1.LiveGiftService/ListSentGifts) printf '%s\n' "tokuly.live.v1.ListSentGiftsResponse" ;;
    tokuly.live.v1.LiveGiftService/ListReceivedGifts) printf '%s\n' "tokuly.live.v1.ListReceivedGiftsResponse" ;;
    tokuly.live.v1.LiveGiftService/ListTopSupporters) printf '%s\n' "tokuly.live.v1.ListTopSupportersResponse" ;;
    tokuly.live.v1.LivePollService/CreatePoll) printf '%s\n' "tokuly.live.v1.CreatePollResponse" ;;
    tokuly.live.v1.LivePollService/VotePoll) printf '%s\n' "tokuly.live.v1.VotePollResponse" ;;
    tokuly.live.v1.LivePollService/EndPoll) printf '%s\n' "tokuly.live.v1.EndPollResponse" ;;
    tokuly.live.v1.LivePollService/ListPolls) printf '%s\n' "tokuly.live.v1.ListPollsResponse" ;;
    tokuly.live.v1.LiveStreamService/CreateStream) printf '%s\n' "tokuly.live.v1.CreateStreamResponse" ;;
    tokuly.live.v1.LiveStreamService/UpdateStream) printf '%s\n' "tokuly.live.v1.UpdateStreamResponse" ;;
    tokuly.live.v1.LiveStreamService/DeleteStream) printf '%s\n' "tokuly.live.v1.DeleteStreamResponse" ;;
    tokuly.live.v1.LiveStreamService/GetStream) printf '%s\n' "tokuly.live.v1.GetStreamResponse" ;;
    tokuly.live.v1.LiveStreamService/ListChannelStreams) printf '%s\n' "tokuly.live.v1.ListChannelStreamsResponse" ;;
    tokuly.live.v1.LiveStreamService/ListLiveStreams) printf '%s\n' "tokuly.live.v1.ListLiveStreamsResponse" ;;
    tokuly.live.v1.LiveStreamService/ListUpcomingStreams) printf '%s\n' "tokuly.live.v1.ListUpcomingStreamsResponse" ;;
    tokuly.live.v1.LiveStreamService/ListSubscribedStreams) printf '%s\n' "tokuly.live.v1.ListSubscribedStreamsResponse" ;;
    tokuly.live.v1.LiveStreamService/ListFriendStreams) printf '%s\n' "tokuly.live.v1.ListFriendStreamsResponse" ;;
    tokuly.live.v1.LiveStreamService/GetIngestInfo) printf '%s\n' "tokuly.live.v1.GetIngestInfoResponse" ;;
    tokuly.live.v1.LiveStreamService/RotateStreamKey) printf '%s\n' "tokuly.live.v1.RotateStreamKeyResponse" ;;
    tokuly.live.v1.LiveStreamService/StartStream) printf '%s\n' "tokuly.live.v1.StartStreamResponse" ;;
    tokuly.live.v1.LiveStreamService/EndStream) printf '%s\n' "tokuly.live.v1.EndStreamResponse" ;;
    tokuly.live.v1.LiveStreamService/SetReminder) printf '%s\n' "tokuly.live.v1.SetReminderResponse" ;;
    tokuly.live.v1.LiveStreamService/ReportWatching) printf '%s\n' "tokuly.live.v1.ReportWatchingResponse" ;;
    tokuly.live.v1.LiveStreamService/ListViewers) printf '%s\n' "tokuly.live.v1.ListViewersResponse" ;;
    tokuly.live.v1.LiveStreamService/RaidStream) printf '%s\n' "tokuly.live.v1.RaidStreamResponse" ;;
    tokuly.live.v1.LiveStreamService/GetRaidSettings) printf '%s\n' "tokuly.live.v1.GetRaidSettingsResponse" ;;
    tokuly.live.v1.LiveStreamService/SetRaidSettings) printf '%s\n' "tokuly.live.v1.SetRaidSettingsResponse" ;;
    tokuly.live.v1.OverlayService/ListOverlayPresets) printf '%s\n' "tokuly.live.v1.ListOverlayPresetsResponse" ;;
    tokuly.live.v1.OverlayService/ListOverlays) printf '%s\n' "tokuly.live.v1.ListOverlaysResponse" ;;
    tokuly.live.v1.OverlayService/CreateOverlay) printf '%s\n' "tokuly.live.v1.CreateOverlayResponse" ;;
    tokuly.live.v1.OverlayService/UpdateOverlay) printf '%s\n' "tokuly.live.v1.UpdateOverlayResponse" ;;
    tokuly.live.v1.OverlayService/DeleteOverlay) printf '%s\n' "tokuly.live.v1.DeleteOverlayResponse" ;;
    tokuly.live.v1.OverlayService/RotateOverlayToken) printf '%s\n' "tokuly.live.v1.RotateOverlayTokenResponse" ;;
    tokuly.live.v1.OverlayService/GetOverlay) printf '%s\n' "tokuly.live.v1.GetOverlayResponse" ;;
    tokuly.live.v1.OverlayService/SendTestAlert) printf '%s\n' "tokuly.live.v1.SendTestAlertResponse" ;;
    tokuly.media.v1.MediaService/CreateUpload) printf '%s\n' "tokuly.media.v1.CreateUploadResponse" ;;
    tokuly.media.v1.MediaService/GetUploadParts) printf '%s\n' "tokuly.media.v1.GetUploadPartsResponse" ;;
    tokuly.media.v1.MediaService/CompleteUpload) printf '%s\n' "tokuly.media.v1.CompleteUploadResponse" ;;
    tokuly.media.v1.MediaService/AbortUpload) printf '%s\n' "tokuly.media.v1.AbortUploadResponse" ;;
    tokuly.media.v1.MediaService/GetAsset) printf '%s\n' "tokuly.media.v1.GetAssetResponse" ;;
    tokuly.media.v1.MediaService/BatchGetAssets) printf '%s\n' "tokuly.media.v1.BatchGetAssetsResponse" ;;
    tokuly.media.v1.MediaService/WatchAsset) printf '%s\n' "tokuly.media.v1.WatchAssetResponse" ;;
    tokuly.media.v1.MediaService/DeleteAsset) printf '%s\n' "tokuly.media.v1.DeleteAssetResponse" ;;
    tokuly.media.v1.MediaService/GetLinkPreview) printf '%s\n' "tokuly.media.v1.GetLinkPreviewResponse" ;;
    tokuly.moments.v1.MomentAdminService/ListPromptRegions) printf '%s\n' "tokuly.moments.v1.ListPromptRegionsResponse" ;;
    tokuly.moments.v1.MomentAdminService/SendPromptNow) printf '%s\n' "tokuly.moments.v1.SendPromptNowResponse" ;;
    tokuly.moments.v1.MomentReactionService/React) printf '%s\n' "tokuly.moments.v1.ReactResponse" ;;
    tokuly.moments.v1.MomentReactionService/RemoveReaction) printf '%s\n' "tokuly.moments.v1.RemoveReactionResponse" ;;
    tokuly.moments.v1.MomentReactionService/ListReactions) printf '%s\n' "tokuly.moments.v1.ListReactionsResponse" ;;
    tokuly.moments.v1.MomentReactionService/ListRealmojis) printf '%s\n' "tokuly.moments.v1.ListRealmojisResponse" ;;
    tokuly.moments.v1.MomentReactionService/SetRealmoji) printf '%s\n' "tokuly.moments.v1.SetRealmojiResponse" ;;
    tokuly.moments.v1.MomentReactionService/DeleteRealmoji) printf '%s\n' "tokuly.moments.v1.DeleteRealmojiResponse" ;;
    tokuly.moments.v1.MomentService/GetToday) printf '%s\n' "tokuly.moments.v1.GetTodayResponse" ;;
    tokuly.moments.v1.MomentService/PostMoment) printf '%s\n' "tokuly.moments.v1.PostMomentResponse" ;;
    tokuly.moments.v1.MomentService/DeleteMoment) printf '%s\n' "tokuly.moments.v1.DeleteMomentResponse" ;;
    tokuly.moments.v1.MomentService/GetMoment) printf '%s\n' "tokuly.moments.v1.GetMomentResponse" ;;
    tokuly.moments.v1.MomentService/ListFriendMoments) printf '%s\n' "tokuly.moments.v1.ListFriendMomentsResponse" ;;
    tokuly.moments.v1.MomentService/ListMapMoments) printf '%s\n' "tokuly.moments.v1.ListMapMomentsResponse" ;;
    tokuly.moments.v1.MomentService/GetCalendar) printf '%s\n' "tokuly.moments.v1.GetCalendarResponse" ;;
    tokuly.moments.v1.MomentService/GetMomentSettings) printf '%s\n' "tokuly.moments.v1.GetMomentSettingsResponse" ;;
    tokuly.moments.v1.MomentService/UpdateMomentSettings) printf '%s\n' "tokuly.moments.v1.UpdateMomentSettingsResponse" ;;
    tokuly.notes.v1.AntennaService/CreateAntenna) printf '%s\n' "tokuly.notes.v1.CreateAntennaResponse" ;;
    tokuly.notes.v1.AntennaService/UpdateAntenna) printf '%s\n' "tokuly.notes.v1.UpdateAntennaResponse" ;;
    tokuly.notes.v1.AntennaService/DeleteAntenna) printf '%s\n' "tokuly.notes.v1.DeleteAntennaResponse" ;;
    tokuly.notes.v1.AntennaService/GetAntenna) printf '%s\n' "tokuly.notes.v1.GetAntennaResponse" ;;
    tokuly.notes.v1.AntennaService/ListAntennas) printf '%s\n' "tokuly.notes.v1.ListAntennasResponse" ;;
    tokuly.notes.v1.AntennaService/GetAntennaTimeline) printf '%s\n' "tokuly.notes.v1.GetAntennaTimelineResponse" ;;
    tokuly.notes.v1.ClipService/CreateClip) printf '%s\n' "tokuly.notes.v1.CreateClipResponse" ;;
    tokuly.notes.v1.ClipService/UpdateClip) printf '%s\n' "tokuly.notes.v1.UpdateClipResponse" ;;
    tokuly.notes.v1.ClipService/DeleteClip) printf '%s\n' "tokuly.notes.v1.DeleteClipResponse" ;;
    tokuly.notes.v1.ClipService/GetClip) printf '%s\n' "tokuly.notes.v1.GetClipResponse" ;;
    tokuly.notes.v1.ClipService/ListClips) printf '%s\n' "tokuly.notes.v1.ListClipsResponse" ;;
    tokuly.notes.v1.ClipService/AddNoteToClip) printf '%s\n' "tokuly.notes.v1.AddNoteToClipResponse" ;;
    tokuly.notes.v1.ClipService/RemoveNoteFromClip) printf '%s\n' "tokuly.notes.v1.RemoveNoteFromClipResponse" ;;
    tokuly.notes.v1.ClipService/GetClipNotes) printf '%s\n' "tokuly.notes.v1.GetClipNotesResponse" ;;
    tokuly.notes.v1.ClipService/ListNoteClips) printf '%s\n' "tokuly.notes.v1.ListNoteClipsResponse" ;;
    tokuly.notes.v1.NoteChannelService/CreateChannel) printf '%s\n' "tokuly.notes.v1.CreateChannelResponse" ;;
    tokuly.notes.v1.NoteChannelService/UpdateChannel) printf '%s\n' "tokuly.notes.v1.UpdateChannelResponse" ;;
    tokuly.notes.v1.NoteChannelService/ArchiveChannel) printf '%s\n' "tokuly.notes.v1.ArchiveChannelResponse" ;;
    tokuly.notes.v1.NoteChannelService/GetChannel) printf '%s\n' "tokuly.notes.v1.GetChannelResponse" ;;
    tokuly.notes.v1.NoteChannelService/ListChannels) printf '%s\n' "tokuly.notes.v1.ListChannelsResponse" ;;
    tokuly.notes.v1.NoteChannelService/FollowChannel) printf '%s\n' "tokuly.notes.v1.FollowChannelResponse" ;;
    tokuly.notes.v1.NoteChannelService/UnfollowChannel) printf '%s\n' "tokuly.notes.v1.UnfollowChannelResponse" ;;
    tokuly.notes.v1.NoteChannelService/AddChannelModerator) printf '%s\n' "tokuly.notes.v1.AddChannelModeratorResponse" ;;
    tokuly.notes.v1.NoteChannelService/RemoveChannelModerator) printf '%s\n' "tokuly.notes.v1.RemoveChannelModeratorResponse" ;;
    tokuly.notes.v1.NoteChannelService/ListChannelModerators) printf '%s\n' "tokuly.notes.v1.ListChannelModeratorsResponse" ;;
    tokuly.notes.v1.NoteChannelService/PinChannelNote) printf '%s\n' "tokuly.notes.v1.PinChannelNoteResponse" ;;
    tokuly.notes.v1.NoteChannelService/UnpinChannelNote) printf '%s\n' "tokuly.notes.v1.UnpinChannelNoteResponse" ;;
    tokuly.notes.v1.NoteChannelService/RemoveChannelNote) printf '%s\n' "tokuly.notes.v1.RemoveChannelNoteResponse" ;;
    tokuly.notes.v1.NoteChannelService/GetChannelTimeline) printf '%s\n' "tokuly.notes.v1.GetChannelTimelineResponse" ;;
    tokuly.notes.v1.NoteDraftService/SaveDraft) printf '%s\n' "tokuly.notes.v1.SaveDraftResponse" ;;
    tokuly.notes.v1.NoteDraftService/GetDraft) printf '%s\n' "tokuly.notes.v1.GetDraftResponse" ;;
    tokuly.notes.v1.NoteDraftService/ListDrafts) printf '%s\n' "tokuly.notes.v1.ListDraftsResponse" ;;
    tokuly.notes.v1.NoteDraftService/DeleteDraft) printf '%s\n' "tokuly.notes.v1.DeleteDraftResponse" ;;
    tokuly.notes.v1.NoteDraftService/PublishDraft) printf '%s\n' "tokuly.notes.v1.PublishDraftResponse" ;;
    tokuly.notes.v1.NoteListService/CreateList) printf '%s\n' "tokuly.notes.v1.CreateListResponse" ;;
    tokuly.notes.v1.NoteListService/UpdateList) printf '%s\n' "tokuly.notes.v1.UpdateListResponse" ;;
    tokuly.notes.v1.NoteListService/DeleteList) printf '%s\n' "tokuly.notes.v1.DeleteListResponse" ;;
    tokuly.notes.v1.NoteListService/GetList) printf '%s\n' "tokuly.notes.v1.GetListResponse" ;;
    tokuly.notes.v1.NoteListService/ListLists) printf '%s\n' "tokuly.notes.v1.ListListsResponse" ;;
    tokuly.notes.v1.NoteListService/ListFollowedLists) printf '%s\n' "tokuly.notes.v1.ListFollowedListsResponse" ;;
    tokuly.notes.v1.NoteListService/ListListsContainingMe) printf '%s\n' "tokuly.notes.v1.ListListsContainingMeResponse" ;;
    tokuly.notes.v1.NoteListService/AddListMembers) printf '%s\n' "tokuly.notes.v1.AddListMembersResponse" ;;
    tokuly.notes.v1.NoteListService/RemoveListMembers) printf '%s\n' "tokuly.notes.v1.RemoveListMembersResponse" ;;
    tokuly.notes.v1.NoteListService/ListListMembers) printf '%s\n' "tokuly.notes.v1.ListListMembersResponse" ;;
    tokuly.notes.v1.NoteListService/LeaveList) printf '%s\n' "tokuly.notes.v1.LeaveListResponse" ;;
    tokuly.notes.v1.NoteListService/FollowList) printf '%s\n' "tokuly.notes.v1.FollowListResponse" ;;
    tokuly.notes.v1.NoteListService/UnfollowList) printf '%s\n' "tokuly.notes.v1.UnfollowListResponse" ;;
    tokuly.notes.v1.NoteListService/GetListTimeline) printf '%s\n' "tokuly.notes.v1.GetListTimelineResponse" ;;
    tokuly.notes.v1.NoteMuteService/GetMuteSettings) printf '%s\n' "tokuly.notes.v1.GetMuteSettingsResponse" ;;
    tokuly.notes.v1.NoteMuteService/UpdateMutedWords) printf '%s\n' "tokuly.notes.v1.UpdateMutedWordsResponse" ;;
    tokuly.notes.v1.NoteMuteService/MuteThread) printf '%s\n' "tokuly.notes.v1.MuteThreadResponse" ;;
    tokuly.notes.v1.NoteMuteService/UnmuteThread) printf '%s\n' "tokuly.notes.v1.UnmuteThreadResponse" ;;
    tokuly.notes.v1.NoteMuteService/HideRenotesFrom) printf '%s\n' "tokuly.notes.v1.HideRenotesFromResponse" ;;
    tokuly.notes.v1.NoteMuteService/ShowRenotesFrom) printf '%s\n' "tokuly.notes.v1.ShowRenotesFromResponse" ;;
    tokuly.notes.v1.NoteService/GetNoteRules) printf '%s\n' "tokuly.notes.v1.GetNoteRulesResponse" ;;
    tokuly.notes.v1.NoteService/AgreeToNoteRules) printf '%s\n' "tokuly.notes.v1.AgreeToNoteRulesResponse" ;;
    tokuly.notes.v1.NoteService/CreateNote) printf '%s\n' "tokuly.notes.v1.CreateNoteResponse" ;;
    tokuly.notes.v1.NoteService/DeleteNote) printf '%s\n' "tokuly.notes.v1.DeleteNoteResponse" ;;
    tokuly.notes.v1.NoteService/SetNoteVisibility) printf '%s\n' "tokuly.notes.v1.SetNoteVisibilityResponse" ;;
    tokuly.notes.v1.NoteService/PinNote) printf '%s\n' "tokuly.notes.v1.PinNoteResponse" ;;
    tokuly.notes.v1.NoteService/UnpinNote) printf '%s\n' "tokuly.notes.v1.UnpinNoteResponse" ;;
    tokuly.notes.v1.NoteService/EditNote) printf '%s\n' "tokuly.notes.v1.EditNoteResponse" ;;
    tokuly.notes.v1.NoteService/ListNoteEdits) printf '%s\n' "tokuly.notes.v1.ListNoteEditsResponse" ;;
    tokuly.notes.v1.NoteService/RedraftNote) printf '%s\n' "tokuly.notes.v1.RedraftNoteResponse" ;;
    tokuly.notes.v1.NoteService/VotePoll) printf '%s\n' "tokuly.notes.v1.VotePollResponse" ;;
    tokuly.notes.v1.NoteService/GetNoteAnalytics) printf '%s\n' "tokuly.notes.v1.GetNoteAnalyticsResponse" ;;
    tokuly.notes.v1.NoteService/GetNote) printf '%s\n' "tokuly.notes.v1.GetNoteResponse" ;;
    tokuly.notes.v1.NoteService/BatchGetNotes) printf '%s\n' "tokuly.notes.v1.BatchGetNotesResponse" ;;
    tokuly.notes.v1.NoteService/GetNoteThread) printf '%s\n' "tokuly.notes.v1.GetNoteThreadResponse" ;;
    tokuly.notes.v1.NoteService/ListNoteQuotes) printf '%s\n' "tokuly.notes.v1.ListNoteQuotesResponse" ;;
    tokuly.notes.v1.NoteService/RecordNoteViews) printf '%s\n' "tokuly.notes.v1.RecordNoteViewsResponse" ;;
    tokuly.notes.v1.NoteService/LikeNote) printf '%s\n' "tokuly.notes.v1.LikeNoteResponse" ;;
    tokuly.notes.v1.NoteService/UnlikeNote) printf '%s\n' "tokuly.notes.v1.UnlikeNoteResponse" ;;
    tokuly.notes.v1.NoteService/RenoteNote) printf '%s\n' "tokuly.notes.v1.RenoteNoteResponse" ;;
    tokuly.notes.v1.NoteService/UndoRenote) printf '%s\n' "tokuly.notes.v1.UndoRenoteResponse" ;;
    tokuly.notes.v1.NoteService/ListNoteLikers) printf '%s\n' "tokuly.notes.v1.ListNoteLikersResponse" ;;
    tokuly.notes.v1.NoteService/ListNoteRenoters) printf '%s\n' "tokuly.notes.v1.ListNoteRenotersResponse" ;;
    tokuly.notes.v1.NoteService/GetHomeTimeline) printf '%s\n' "tokuly.notes.v1.GetHomeTimelineResponse" ;;
    tokuly.notes.v1.NoteService/GetFollowingTimeline) printf '%s\n' "tokuly.notes.v1.GetFollowingTimelineResponse" ;;
    tokuly.notes.v1.NoteService/GetGlobalTimeline) printf '%s\n' "tokuly.notes.v1.GetGlobalTimelineResponse" ;;
    tokuly.notes.v1.NoteService/GetUserTimeline) printf '%s\n' "tokuly.notes.v1.GetUserTimelineResponse" ;;
    tokuly.notes.v1.NoteService/GetHashtagTimeline) printf '%s\n' "tokuly.notes.v1.GetHashtagTimelineResponse" ;;
    tokuly.notes.v1.NoteService/GetMentionsTimeline) printf '%s\n' "tokuly.notes.v1.GetMentionsTimelineResponse" ;;
    tokuly.notes.v1.NoteService/ListTrendingHashtags) printf '%s\n' "tokuly.notes.v1.ListTrendingHashtagsResponse" ;;
    tokuly.notes.v1.NoteService/ListTrendingNotes) printf '%s\n' "tokuly.notes.v1.ListTrendingNotesResponse" ;;
    tokuly.notes.v1.NoteService/SearchHashtags) printf '%s\n' "tokuly.notes.v1.SearchHashtagsResponse" ;;
    tokuly.notes.v1.StoryService/CreateStory) printf '%s\n' "tokuly.notes.v1.CreateStoryResponse" ;;
    tokuly.notes.v1.StoryService/DeleteStory) printf '%s\n' "tokuly.notes.v1.DeleteStoryResponse" ;;
    tokuly.notes.v1.StoryService/GetStory) printf '%s\n' "tokuly.notes.v1.GetStoryResponse" ;;
    tokuly.notes.v1.StoryService/GetStoryTray) printf '%s\n' "tokuly.notes.v1.GetStoryTrayResponse" ;;
    tokuly.notes.v1.StoryService/ListUserStories) printf '%s\n' "tokuly.notes.v1.ListUserStoriesResponse" ;;
    tokuly.notes.v1.StoryService/MarkStoryViewed) printf '%s\n' "tokuly.notes.v1.MarkStoryViewedResponse" ;;
    tokuly.notes.v1.StoryService/ListStoryViewers) printf '%s\n' "tokuly.notes.v1.ListStoryViewersResponse" ;;
    tokuly.notes.v1.StoryService/ReactToStory) printf '%s\n' "tokuly.notes.v1.ReactToStoryResponse" ;;
    tokuly.notes.v1.StoryService/RemoveStoryReaction) printf '%s\n' "tokuly.notes.v1.RemoveStoryReactionResponse" ;;
    tokuly.notes.v1.StoryService/GetStoryCalendar) printf '%s\n' "tokuly.notes.v1.GetStoryCalendarResponse" ;;
    tokuly.notes.v1.StoryService/ListArchivedStories) printf '%s\n' "tokuly.notes.v1.ListArchivedStoriesResponse" ;;
    tokuly.notes.v1.StoryService/CreateHighlight) printf '%s\n' "tokuly.notes.v1.CreateHighlightResponse" ;;
    tokuly.notes.v1.StoryService/UpdateHighlight) printf '%s\n' "tokuly.notes.v1.UpdateHighlightResponse" ;;
    tokuly.notes.v1.StoryService/DeleteHighlight) printf '%s\n' "tokuly.notes.v1.DeleteHighlightResponse" ;;
    tokuly.notes.v1.StoryService/ReorderHighlights) printf '%s\n' "tokuly.notes.v1.ReorderHighlightsResponse" ;;
    tokuly.notes.v1.StoryService/ListHighlights) printf '%s\n' "tokuly.notes.v1.ListHighlightsResponse" ;;
    tokuly.notes.v1.StoryService/GetHighlight) printf '%s\n' "tokuly.notes.v1.GetHighlightResponse" ;;
    tokuly.notify.v1.InboxService/ListNotifications) printf '%s\n' "tokuly.notify.v1.ListNotificationsResponse" ;;
    tokuly.notify.v1.InboxService/GetUnreadCount) printf '%s\n' "tokuly.notify.v1.GetUnreadCountResponse" ;;
    tokuly.notify.v1.InboxService/MarkRead) printf '%s\n' "tokuly.notify.v1.MarkReadResponse" ;;
    tokuly.notify.v1.InboxService/DeleteNotifications) printf '%s\n' "tokuly.notify.v1.DeleteNotificationsResponse" ;;
    tokuly.notify.v1.InboxService/ClearNotifications) printf '%s\n' "tokuly.notify.v1.ClearNotificationsResponse" ;;
    tokuly.notify.v1.PreferencesService/GetPreferences) printf '%s\n' "tokuly.notify.v1.GetPreferencesResponse" ;;
    tokuly.notify.v1.PreferencesService/UpdatePreferences) printf '%s\n' "tokuly.notify.v1.UpdatePreferencesResponse" ;;
    tokuly.notify.v1.PreferencesService/PausePush) printf '%s\n' "tokuly.notify.v1.PausePushResponse" ;;
    tokuly.notify.v1.PreferencesService/ResumePush) printf '%s\n' "tokuly.notify.v1.ResumePushResponse" ;;
    tokuly.notify.v1.PreferencesService/MuteUser) printf '%s\n' "tokuly.notify.v1.MuteUserResponse" ;;
    tokuly.notify.v1.PreferencesService/UnmuteUser) printf '%s\n' "tokuly.notify.v1.UnmuteUserResponse" ;;
    tokuly.notify.v1.PreferencesService/ListMutedUsers) printf '%s\n' "tokuly.notify.v1.ListMutedUsersResponse" ;;
    tokuly.notify.v1.PushService/GetPushConfig) printf '%s\n' "tokuly.notify.v1.GetPushConfigResponse" ;;
    tokuly.notify.v1.PushService/RegisterDevice) printf '%s\n' "tokuly.notify.v1.RegisterDeviceResponse" ;;
    tokuly.notify.v1.PushService/UnregisterDevice) printf '%s\n' "tokuly.notify.v1.UnregisterDeviceResponse" ;;
    tokuly.notify.v1.PushService/ListDevices) printf '%s\n' "tokuly.notify.v1.ListDevicesResponse" ;;
    tokuly.notify.v1.PushService/SendTestPush) printf '%s\n' "tokuly.notify.v1.SendTestPushResponse" ;;
    tokuly.plans.v1.AnniversaryService/CreateCountdown) printf '%s\n' "tokuly.plans.v1.CreateCountdownResponse" ;;
    tokuly.plans.v1.AnniversaryService/UpdateCountdown) printf '%s\n' "tokuly.plans.v1.UpdateCountdownResponse" ;;
    tokuly.plans.v1.AnniversaryService/DeleteCountdown) printf '%s\n' "tokuly.plans.v1.DeleteCountdownResponse" ;;
    tokuly.plans.v1.AnniversaryService/GetCountdown) printf '%s\n' "tokuly.plans.v1.GetCountdownResponse" ;;
    tokuly.plans.v1.AnniversaryService/ListCountdowns) printf '%s\n' "tokuly.plans.v1.ListCountdownsResponse" ;;
    tokuly.plans.v1.AnniversaryService/StartFriendshipCounter) printf '%s\n' "tokuly.plans.v1.StartFriendshipCounterResponse" ;;
    tokuly.plans.v1.AnniversaryService/InviteCouple) printf '%s\n' "tokuly.plans.v1.InviteCoupleResponse" ;;
    tokuly.plans.v1.AnniversaryService/RespondCoupleInvite) printf '%s\n' "tokuly.plans.v1.RespondCoupleInviteResponse" ;;
    tokuly.plans.v1.AnniversaryService/UpdateAnniversary) printf '%s\n' "tokuly.plans.v1.UpdateAnniversaryResponse" ;;
    tokuly.plans.v1.AnniversaryService/EndAnniversary) printf '%s\n' "tokuly.plans.v1.EndAnniversaryResponse" ;;
    tokuly.plans.v1.AnniversaryService/ListAnniversaries) printf '%s\n' "tokuly.plans.v1.ListAnniversariesResponse" ;;
    tokuly.plans.v1.AnniversaryService/ListBirthdays) printf '%s\n' "tokuly.plans.v1.ListBirthdaysResponse" ;;
    tokuly.plans.v1.AnniversaryService/GetPlansSettings) printf '%s\n' "tokuly.plans.v1.GetPlansSettingsResponse" ;;
    tokuly.plans.v1.AnniversaryService/UpdatePlansSettings) printf '%s\n' "tokuly.plans.v1.UpdatePlansSettingsResponse" ;;
    tokuly.plans.v1.CalendarService/GetCalendar) printf '%s\n' "tokuly.plans.v1.GetCalendarResponse" ;;
    tokuly.plans.v1.FreeService/SetFreeStatus) printf '%s\n' "tokuly.plans.v1.SetFreeStatusResponse" ;;
    tokuly.plans.v1.FreeService/ClearFreeStatus) printf '%s\n' "tokuly.plans.v1.ClearFreeStatusResponse" ;;
    tokuly.plans.v1.FreeService/GetFreeStatus) printf '%s\n' "tokuly.plans.v1.GetFreeStatusResponse" ;;
    tokuly.plans.v1.FreeService/ListFreeFriends) printf '%s\n' "tokuly.plans.v1.ListFreeFriendsResponse" ;;
    tokuly.plans.v1.FreeService/AnswerFreeStatus) printf '%s\n' "tokuly.plans.v1.AnswerFreeStatusResponse" ;;
    tokuly.plans.v1.FreeService/ListFreeAnswers) printf '%s\n' "tokuly.plans.v1.ListFreeAnswersResponse" ;;
    tokuly.plans.v1.FreeService/SetFreeAlert) printf '%s\n' "tokuly.plans.v1.SetFreeAlertResponse" ;;
    tokuly.plans.v1.FreeService/ListFreeAlerts) printf '%s\n' "tokuly.plans.v1.ListFreeAlertsResponse" ;;
    tokuly.plans.v1.PlanService/CreatePlan) printf '%s\n' "tokuly.plans.v1.CreatePlanResponse" ;;
    tokuly.plans.v1.PlanService/GetPlan) printf '%s\n' "tokuly.plans.v1.GetPlanResponse" ;;
    tokuly.plans.v1.PlanService/UpdatePlan) printf '%s\n' "tokuly.plans.v1.UpdatePlanResponse" ;;
    tokuly.plans.v1.PlanService/CancelPlan) printf '%s\n' "tokuly.plans.v1.CancelPlanResponse" ;;
    tokuly.plans.v1.PlanService/ListPlans) printf '%s\n' "tokuly.plans.v1.ListPlansResponse" ;;
    tokuly.plans.v1.PlanService/InviteToPlan) printf '%s\n' "tokuly.plans.v1.InviteToPlanResponse" ;;
    tokuly.plans.v1.PlanService/RemovePlanParticipant) printf '%s\n' "tokuly.plans.v1.RemovePlanParticipantResponse" ;;
    tokuly.plans.v1.PlanService/LeavePlan) printf '%s\n' "tokuly.plans.v1.LeavePlanResponse" ;;
    tokuly.plans.v1.PlanService/SetPlanRole) printf '%s\n' "tokuly.plans.v1.SetPlanRoleResponse" ;;
    tokuly.plans.v1.PlanService/RespondToPlan) printf '%s\n' "tokuly.plans.v1.RespondToPlanResponse" ;;
    tokuly.plans.v1.PlanService/AddChecklistItem) printf '%s\n' "tokuly.plans.v1.AddChecklistItemResponse" ;;
    tokuly.plans.v1.PlanService/UpdateChecklistItem) printf '%s\n' "tokuly.plans.v1.UpdateChecklistItemResponse" ;;
    tokuly.plans.v1.PlanService/RemoveChecklistItem) printf '%s\n' "tokuly.plans.v1.RemoveChecklistItemResponse" ;;
    tokuly.plans.v1.PlanService/AddExpense) printf '%s\n' "tokuly.plans.v1.AddExpenseResponse" ;;
    tokuly.plans.v1.PlanService/UpdateExpense) printf '%s\n' "tokuly.plans.v1.UpdateExpenseResponse" ;;
    tokuly.plans.v1.PlanService/RemoveExpense) printf '%s\n' "tokuly.plans.v1.RemoveExpenseResponse" ;;
    tokuly.plans.v1.PlanService/ListExpenses) printf '%s\n' "tokuly.plans.v1.ListExpensesResponse" ;;
    tokuly.plans.v1.PlanService/GetSplit) printf '%s\n' "tokuly.plans.v1.GetSplitResponse" ;;
    tokuly.plans.v1.PlanService/SettleTransfer) printf '%s\n' "tokuly.plans.v1.SettleTransferResponse" ;;
    tokuly.plans.v1.PlanService/RemoveSettlement) printf '%s\n' "tokuly.plans.v1.RemoveSettlementResponse" ;;
    tokuly.plans.v1.PollService/CreatePoll) printf '%s\n' "tokuly.plans.v1.CreatePollResponse" ;;
    tokuly.plans.v1.PollService/GetPoll) printf '%s\n' "tokuly.plans.v1.GetPollResponse" ;;
    tokuly.plans.v1.PollService/UpdatePoll) printf '%s\n' "tokuly.plans.v1.UpdatePollResponse" ;;
    tokuly.plans.v1.PollService/ListPolls) printf '%s\n' "tokuly.plans.v1.ListPollsResponse" ;;
    tokuly.plans.v1.PollService/InviteToPoll) printf '%s\n' "tokuly.plans.v1.InviteToPollResponse" ;;
    tokuly.plans.v1.PollService/AnswerPoll) printf '%s\n' "tokuly.plans.v1.AnswerPollResponse" ;;
    tokuly.plans.v1.PollService/ClosePoll) printf '%s\n' "tokuly.plans.v1.ClosePollResponse" ;;
    tokuly.plans.v1.PollService/ReopenPoll) printf '%s\n' "tokuly.plans.v1.ReopenPollResponse" ;;
    tokuly.plans.v1.PollService/FinalizePoll) printf '%s\n' "tokuly.plans.v1.FinalizePollResponse" ;;
    tokuly.plans.v1.PollService/DeletePoll) printf '%s\n' "tokuly.plans.v1.DeletePollResponse" ;;
    tokuly.plans.v1.PollService/LeavePoll) printf '%s\n' "tokuly.plans.v1.LeavePollResponse" ;;
    tokuly.plans.v1.PollService/RemovePollParticipant) printf '%s\n' "tokuly.plans.v1.RemovePollParticipantResponse" ;;
    tokuly.plans.v1.PollService/RemindPollParticipants) printf '%s\n' "tokuly.plans.v1.RemindPollParticipantsResponse" ;;
    tokuly.quest.v1.BadgeService/ListBadgeCatalog) printf '%s\n' "tokuly.quest.v1.ListBadgeCatalogResponse" ;;
    tokuly.quest.v1.BadgeService/GetBadge) printf '%s\n' "tokuly.quest.v1.GetBadgeResponse" ;;
    tokuly.quest.v1.BadgeService/ListUserBadges) printf '%s\n' "tokuly.quest.v1.ListUserBadgesResponse" ;;
    tokuly.quest.v1.BadgeService/SetShowcase) printf '%s\n' "tokuly.quest.v1.SetShowcaseResponse" ;;
    tokuly.quest.v1.BadgeService/SetTitle) printf '%s\n' "tokuly.quest.v1.SetTitleResponse" ;;
    tokuly.quest.v1.LeaderboardService/ListLeaderboards) printf '%s\n' "tokuly.quest.v1.ListLeaderboardsResponse" ;;
    tokuly.quest.v1.LeaderboardService/GetLeaderboard) printf '%s\n' "tokuly.quest.v1.GetLeaderboardResponse" ;;
    tokuly.quest.v1.LeaderboardService/GetSeason) printf '%s\n' "tokuly.quest.v1.GetSeasonResponse" ;;
    tokuly.quest.v1.LeaderboardService/ListSeasonResults) printf '%s\n' "tokuly.quest.v1.ListSeasonResultsResponse" ;;
    tokuly.quest.v1.MissionService/ListMissions) printf '%s\n' "tokuly.quest.v1.ListMissionsResponse" ;;
    tokuly.quest.v1.MissionService/ClaimMission) printf '%s\n' "tokuly.quest.v1.ClaimMissionResponse" ;;
    tokuly.quest.v1.MissionService/RerollMission) printf '%s\n' "tokuly.quest.v1.RerollMissionResponse" ;;
    tokuly.quest.v1.QuestAdminService/AwardBadge) printf '%s\n' "tokuly.quest.v1.AwardBadgeResponse" ;;
    tokuly.quest.v1.QuestAdminService/RevokeBadge) printf '%s\n' "tokuly.quest.v1.RevokeBadgeResponse" ;;
    tokuly.quest.v1.QuestAdminService/ListBadgeActions) printf '%s\n' "tokuly.quest.v1.ListBadgeActionsResponse" ;;
    tokuly.quest.v1.QuestService/GetProgress) printf '%s\n' "tokuly.quest.v1.GetProgressResponse" ;;
    tokuly.quest.v1.QuestService/ListXpHistory) printf '%s\n' "tokuly.quest.v1.ListXpHistoryResponse" ;;
    tokuly.quest.v1.QuestService/ListEarningRules) printf '%s\n' "tokuly.quest.v1.ListEarningRulesResponse" ;;
    tokuly.quest.v1.QuestService/GetProfile) printf '%s\n' "tokuly.quest.v1.GetProfileResponse" ;;
    tokuly.quest.v1.QuestService/GetPreferences) printf '%s\n' "tokuly.quest.v1.GetPreferencesResponse" ;;
    tokuly.quest.v1.QuestService/UpdatePreferences) printf '%s\n' "tokuly.quest.v1.UpdatePreferencesResponse" ;;
    tokuly.quest.v1.StreakService/ListStreaks) printf '%s\n' "tokuly.quest.v1.ListStreaksResponse" ;;
    tokuly.quest.v1.StreakService/GetStreak) printf '%s\n' "tokuly.quest.v1.GetStreakResponse" ;;
    tokuly.quest.v1.StreakService/RestoreStreak) printf '%s\n' "tokuly.quest.v1.RestoreStreakResponse" ;;
    tokuly.realtime.v1.RealtimeService/GetEndpoints) printf '%s\n' "tokuly.realtime.v1.GetEndpointsResponse" ;;
    tokuly.school.v1.AssignmentService/ListAssignments) printf '%s\n' "tokuly.school.v1.ListAssignmentsResponse" ;;
    tokuly.school.v1.AssignmentService/CreateAssignment) printf '%s\n' "tokuly.school.v1.CreateAssignmentResponse" ;;
    tokuly.school.v1.AssignmentService/UpdateAssignment) printf '%s\n' "tokuly.school.v1.UpdateAssignmentResponse" ;;
    tokuly.school.v1.AssignmentService/DeleteAssignment) printf '%s\n' "tokuly.school.v1.DeleteAssignmentResponse" ;;
    tokuly.school.v1.ExamService/ListExams) printf '%s\n' "tokuly.school.v1.ListExamsResponse" ;;
    tokuly.school.v1.ExamService/GetExam) printf '%s\n' "tokuly.school.v1.GetExamResponse" ;;
    tokuly.school.v1.ExamService/CreateExam) printf '%s\n' "tokuly.school.v1.CreateExamResponse" ;;
    tokuly.school.v1.ExamService/UpdateExam) printf '%s\n' "tokuly.school.v1.UpdateExamResponse" ;;
    tokuly.school.v1.ExamService/DeleteExam) printf '%s\n' "tokuly.school.v1.DeleteExamResponse" ;;
    tokuly.school.v1.ExamService/PutExamSubject) printf '%s\n' "tokuly.school.v1.PutExamSubjectResponse" ;;
    tokuly.school.v1.ExamService/DeleteExamSubject) printf '%s\n' "tokuly.school.v1.DeleteExamSubjectResponse" ;;
    tokuly.school.v1.ExamService/SetExamResult) printf '%s\n' "tokuly.school.v1.SetExamResultResponse" ;;
    tokuly.school.v1.SchoolService/GetSchoolSettings) printf '%s\n' "tokuly.school.v1.GetSchoolSettingsResponse" ;;
    tokuly.school.v1.SchoolService/UpdateSchoolSettings) printf '%s\n' "tokuly.school.v1.UpdateSchoolSettingsResponse" ;;
    tokuly.school.v1.StudyRoomService/CreateStudyRoom) printf '%s\n' "tokuly.school.v1.CreateStudyRoomResponse" ;;
    tokuly.school.v1.StudyRoomService/GetStudyRoom) printf '%s\n' "tokuly.school.v1.GetStudyRoomResponse" ;;
    tokuly.school.v1.StudyRoomService/UpdateStudyRoom) printf '%s\n' "tokuly.school.v1.UpdateStudyRoomResponse" ;;
    tokuly.school.v1.StudyRoomService/CloseStudyRoom) printf '%s\n' "tokuly.school.v1.CloseStudyRoomResponse" ;;
    tokuly.school.v1.StudyRoomService/ListStudyRooms) printf '%s\n' "tokuly.school.v1.ListStudyRoomsResponse" ;;
    tokuly.school.v1.StudyRoomService/JoinStudyRoom) printf '%s\n' "tokuly.school.v1.JoinStudyRoomResponse" ;;
    tokuly.school.v1.StudyRoomService/LeaveStudyRoom) printf '%s\n' "tokuly.school.v1.LeaveStudyRoomResponse" ;;
    tokuly.school.v1.StudyRoomService/SetStudyRoomSubject) printf '%s\n' "tokuly.school.v1.SetStudyRoomSubjectResponse" ;;
    tokuly.school.v1.StudyRoomService/ControlStudyRoomTimer) printf '%s\n' "tokuly.school.v1.ControlStudyRoomTimerResponse" ;;
    tokuly.school.v1.StudyRoomService/SendStudyRoomReaction) printf '%s\n' "tokuly.school.v1.SendStudyRoomReactionResponse" ;;
    tokuly.school.v1.StudyRoomService/InviteToStudyRoom) printf '%s\n' "tokuly.school.v1.InviteToStudyRoomResponse" ;;
    tokuly.school.v1.StudyRoomService/UninviteFromStudyRoom) printf '%s\n' "tokuly.school.v1.UninviteFromStudyRoomResponse" ;;
    tokuly.school.v1.StudyRoomService/RemoveStudyRoomMember) printf '%s\n' "tokuly.school.v1.RemoveStudyRoomMemberResponse" ;;
    tokuly.school.v1.StudyService/StartStudySession) printf '%s\n' "tokuly.school.v1.StartStudySessionResponse" ;;
    tokuly.school.v1.StudyService/PauseStudySession) printf '%s\n' "tokuly.school.v1.PauseStudySessionResponse" ;;
    tokuly.school.v1.StudyService/ResumeStudySession) printf '%s\n' "tokuly.school.v1.ResumeStudySessionResponse" ;;
    tokuly.school.v1.StudyService/StopStudySession) printf '%s\n' "tokuly.school.v1.StopStudySessionResponse" ;;
    tokuly.school.v1.StudyService/HeartbeatStudySession) printf '%s\n' "tokuly.school.v1.HeartbeatStudySessionResponse" ;;
    tokuly.school.v1.StudyService/SkipStudyPhase) printf '%s\n' "tokuly.school.v1.SkipStudyPhaseResponse" ;;
    tokuly.school.v1.StudyService/GetCurrentStudySession) printf '%s\n' "tokuly.school.v1.GetCurrentStudySessionResponse" ;;
    tokuly.school.v1.StudyService/LogStudySession) printf '%s\n' "tokuly.school.v1.LogStudySessionResponse" ;;
    tokuly.school.v1.StudyService/UpdateStudySession) printf '%s\n' "tokuly.school.v1.UpdateStudySessionResponse" ;;
    tokuly.school.v1.StudyService/DeleteStudySession) printf '%s\n' "tokuly.school.v1.DeleteStudySessionResponse" ;;
    tokuly.school.v1.StudyService/ListStudySessions) printf '%s\n' "tokuly.school.v1.ListStudySessionsResponse" ;;
    tokuly.school.v1.StudyService/GetStudySummary) printf '%s\n' "tokuly.school.v1.GetStudySummaryResponse" ;;
    tokuly.school.v1.StudyService/GetStudyProgress) printf '%s\n' "tokuly.school.v1.GetStudyProgressResponse" ;;
    tokuly.school.v1.StudyService/GetStudyHeatmap) printf '%s\n' "tokuly.school.v1.GetStudyHeatmapResponse" ;;
    tokuly.school.v1.StudyService/ListStudyingFriends) printf '%s\n' "tokuly.school.v1.ListStudyingFriendsResponse" ;;
    tokuly.school.v1.StudyService/GetStudyRanking) printf '%s\n' "tokuly.school.v1.GetStudyRankingResponse" ;;
    tokuly.school.v1.StudyService/CheerStudy) printf '%s\n' "tokuly.school.v1.CheerStudyResponse" ;;
    tokuly.school.v1.StudyService/ListStudyCheers) printf '%s\n' "tokuly.school.v1.ListStudyCheersResponse" ;;
    tokuly.school.v1.TimetableService/ListLayoutPresets) printf '%s\n' "tokuly.school.v1.ListLayoutPresetsResponse" ;;
    tokuly.school.v1.TimetableService/ListSubjects) printf '%s\n' "tokuly.school.v1.ListSubjectsResponse" ;;
    tokuly.school.v1.TimetableService/CreateSubject) printf '%s\n' "tokuly.school.v1.CreateSubjectResponse" ;;
    tokuly.school.v1.TimetableService/UpdateSubject) printf '%s\n' "tokuly.school.v1.UpdateSubjectResponse" ;;
    tokuly.school.v1.TimetableService/DeleteSubject) printf '%s\n' "tokuly.school.v1.DeleteSubjectResponse" ;;
    tokuly.school.v1.TimetableService/ListTerms) printf '%s\n' "tokuly.school.v1.ListTermsResponse" ;;
    tokuly.school.v1.TimetableService/GetTerm) printf '%s\n' "tokuly.school.v1.GetTermResponse" ;;
    tokuly.school.v1.TimetableService/CreateTerm) printf '%s\n' "tokuly.school.v1.CreateTermResponse" ;;
    tokuly.school.v1.TimetableService/UpdateTerm) printf '%s\n' "tokuly.school.v1.UpdateTermResponse" ;;
    tokuly.school.v1.TimetableService/DeleteTerm) printf '%s\n' "tokuly.school.v1.DeleteTermResponse" ;;
    tokuly.school.v1.TimetableService/PutTimetableEntries) printf '%s\n' "tokuly.school.v1.PutTimetableEntriesResponse" ;;
    tokuly.school.v1.TimetableService/DeleteTimetableEntries) printf '%s\n' "tokuly.school.v1.DeleteTimetableEntriesResponse" ;;
    tokuly.school.v1.TimetableService/CreateTimetableChange) printf '%s\n' "tokuly.school.v1.CreateTimetableChangeResponse" ;;
    tokuly.school.v1.TimetableService/DeleteTimetableChange) printf '%s\n' "tokuly.school.v1.DeleteTimetableChangeResponse" ;;
    tokuly.school.v1.TimetableService/CreateDayOverride) printf '%s\n' "tokuly.school.v1.CreateDayOverrideResponse" ;;
    tokuly.school.v1.TimetableService/DeleteDayOverride) printf '%s\n' "tokuly.school.v1.DeleteDayOverrideResponse" ;;
    tokuly.school.v1.TimetableService/GetDay) printf '%s\n' "tokuly.school.v1.GetDayResponse" ;;
    tokuly.school.v1.TimetableService/ListDays) printf '%s\n' "tokuly.school.v1.ListDaysResponse" ;;
    tokuly.school.v1.TimetableService/GetNow) printf '%s\n' "tokuly.school.v1.GetNowResponse" ;;
    tokuly.school.v1.TimetableService/ListFriendTimetables) printf '%s\n' "tokuly.school.v1.ListFriendTimetablesResponse" ;;
    tokuly.school.v1.TimetableService/GetFriendTimetable) printf '%s\n' "tokuly.school.v1.GetFriendTimetableResponse" ;;
    tokuly.school.v1.TimetableService/CopyFriendTimetable) printf '%s\n' "tokuly.school.v1.CopyFriendTimetableResponse" ;;
    tokuly.school.v1.TimetableService/FindCommonFreePeriods) printf '%s\n' "tokuly.school.v1.FindCommonFreePeriodsResponse" ;;
    tokuly.search.v1.SearchAdminService/GetIndexStats) printf '%s\n' "tokuly.search.v1.GetIndexStatsResponse" ;;
    tokuly.search.v1.SearchAdminService/Reindex) printf '%s\n' "tokuly.search.v1.ReindexResponse" ;;
    tokuly.search.v1.SearchAdminService/DeleteDocument) printf '%s\n' "tokuly.search.v1.DeleteDocumentResponse" ;;
    tokuly.search.v1.SearchAdminService/ListBlockedTerms) printf '%s\n' "tokuly.search.v1.ListBlockedTermsResponse" ;;
    tokuly.search.v1.SearchAdminService/AddBlockedTerm) printf '%s\n' "tokuly.search.v1.AddBlockedTermResponse" ;;
    tokuly.search.v1.SearchAdminService/RemoveBlockedTerm) printf '%s\n' "tokuly.search.v1.RemoveBlockedTermResponse" ;;
    tokuly.search.v1.SearchAdminService/ListSynonymGroups) printf '%s\n' "tokuly.search.v1.ListSynonymGroupsResponse" ;;
    tokuly.search.v1.SearchAdminService/SaveSynonymGroup) printf '%s\n' "tokuly.search.v1.SaveSynonymGroupResponse" ;;
    tokuly.search.v1.SearchAdminService/DeleteSynonymGroup) printf '%s\n' "tokuly.search.v1.DeleteSynonymGroupResponse" ;;
    tokuly.search.v1.SearchService/Search) printf '%s\n' "tokuly.search.v1.SearchResponse" ;;
    tokuly.search.v1.SearchService/Suggest) printf '%s\n' "tokuly.search.v1.SuggestResponse" ;;
    tokuly.search.v1.SearchService/GetTrending) printf '%s\n' "tokuly.search.v1.GetTrendingResponse" ;;
    tokuly.search.v1.SearchService/ListRecentSearches) printf '%s\n' "tokuly.search.v1.ListRecentSearchesResponse" ;;
    tokuly.search.v1.SearchService/DeleteRecentSearch) printf '%s\n' "tokuly.search.v1.DeleteRecentSearchResponse" ;;
    tokuly.search.v1.SearchService/ClearRecentSearches) printf '%s\n' "tokuly.search.v1.ClearRecentSearchesResponse" ;;
    tokuly.search.v1.SearchService/SetHistoryPaused) printf '%s\n' "tokuly.search.v1.SetHistoryPausedResponse" ;;
    tokuly.shorts.v1.ShortAnalyticsService/GetShortAnalytics) printf '%s\n' "tokuly.shorts.v1.GetShortAnalyticsResponse" ;;
    tokuly.shorts.v1.ShortAnalyticsService/GetChannelShortsAnalytics) printf '%s\n' "tokuly.shorts.v1.GetChannelShortsAnalyticsResponse" ;;
    tokuly.shorts.v1.ShortDiscoveryService/ListChannelShorts) printf '%s\n' "tokuly.shorts.v1.ListChannelShortsResponse" ;;
    tokuly.shorts.v1.ShortDiscoveryService/ListUserShorts) printf '%s\n' "tokuly.shorts.v1.ListUserShortsResponse" ;;
    tokuly.shorts.v1.ShortDiscoveryService/GetHashtag) printf '%s\n' "tokuly.shorts.v1.GetHashtagResponse" ;;
    tokuly.shorts.v1.ShortDiscoveryService/ListHashtagShorts) printf '%s\n' "tokuly.shorts.v1.ListHashtagShortsResponse" ;;
    tokuly.shorts.v1.ShortDiscoveryService/ListTrendingHashtags) printf '%s\n' "tokuly.shorts.v1.ListTrendingHashtagsResponse" ;;
    tokuly.shorts.v1.ShortDiscoveryService/SuggestHashtags) printf '%s\n' "tokuly.shorts.v1.SuggestHashtagsResponse" ;;
    tokuly.shorts.v1.ShortDiscoveryService/GetSound) printf '%s\n' "tokuly.shorts.v1.GetSoundResponse" ;;
    tokuly.shorts.v1.ShortDiscoveryService/ListSoundShorts) printf '%s\n' "tokuly.shorts.v1.ListSoundShortsResponse" ;;
    tokuly.shorts.v1.ShortDiscoveryService/SuggestSounds) printf '%s\n' "tokuly.shorts.v1.SuggestSoundsResponse" ;;
    tokuly.shorts.v1.ShortFeedService/GetForYouFeed) printf '%s\n' "tokuly.shorts.v1.GetForYouFeedResponse" ;;
    tokuly.shorts.v1.ShortFeedService/GetFollowingFeed) printf '%s\n' "tokuly.shorts.v1.GetFollowingFeedResponse" ;;
    tokuly.shorts.v1.ShortFeedService/GetFriendsFeed) printf '%s\n' "tokuly.shorts.v1.GetFriendsFeedResponse" ;;
    tokuly.shorts.v1.ShortFeedService/ReportPlayback) printf '%s\n' "tokuly.shorts.v1.ReportPlaybackResponse" ;;
    tokuly.shorts.v1.ShortFeedService/MarkNotInterested) printf '%s\n' "tokuly.shorts.v1.MarkNotInterestedResponse" ;;
    tokuly.shorts.v1.ShortFeedService/UndoNotInterested) printf '%s\n' "tokuly.shorts.v1.UndoNotInterestedResponse" ;;
    tokuly.shorts.v1.ShortService/CreateShort) printf '%s\n' "tokuly.shorts.v1.CreateShortResponse" ;;
    tokuly.shorts.v1.ShortService/UpdateShort) printf '%s\n' "tokuly.shorts.v1.UpdateShortResponse" ;;
    tokuly.shorts.v1.ShortService/DeleteShort) printf '%s\n' "tokuly.shorts.v1.DeleteShortResponse" ;;
    tokuly.shorts.v1.ShortService/GetShort) printf '%s\n' "tokuly.shorts.v1.GetShortResponse" ;;
    tokuly.shorts.v1.ShortService/BatchGetShorts) printf '%s\n' "tokuly.shorts.v1.BatchGetShortsResponse" ;;
    tokuly.shorts.v1.ShortService/ListMyShorts) printf '%s\n' "tokuly.shorts.v1.ListMyShortsResponse" ;;
    tokuly.shorts.v1.ShortService/PinShort) printf '%s\n' "tokuly.shorts.v1.PinShortResponse" ;;
    tokuly.shorts.v1.ShortService/UnpinShort) printf '%s\n' "tokuly.shorts.v1.UnpinShortResponse" ;;
    tokuly.shorts.v1.ShortService/SaveShort) printf '%s\n' "tokuly.shorts.v1.SaveShortResponse" ;;
    tokuly.shorts.v1.ShortService/UnsaveShort) printf '%s\n' "tokuly.shorts.v1.UnsaveShortResponse" ;;
    tokuly.shorts.v1.ShortService/ListSavedShorts) printf '%s\n' "tokuly.shorts.v1.ListSavedShortsResponse" ;;
    tokuly.shorts.v1.ShortService/ListLikedShorts) printf '%s\n' "tokuly.shorts.v1.ListLikedShortsResponse" ;;
    tokuly.shorts.v1.ShortService/ShareShort) printf '%s\n' "tokuly.shorts.v1.ShareShortResponse" ;;
    tokuly.shorts.v1.ShortService/ListRemixes) printf '%s\n' "tokuly.shorts.v1.ListRemixesResponse" ;;
    tokuly.social.v1.CircleService/ListCircles) printf '%s\n' "tokuly.social.v1.ListCirclesResponse" ;;
    tokuly.social.v1.CircleService/GetCircle) printf '%s\n' "tokuly.social.v1.GetCircleResponse" ;;
    tokuly.social.v1.CircleService/CreateCircle) printf '%s\n' "tokuly.social.v1.CreateCircleResponse" ;;
    tokuly.social.v1.CircleService/UpdateCircle) printf '%s\n' "tokuly.social.v1.UpdateCircleResponse" ;;
    tokuly.social.v1.CircleService/DeleteCircle) printf '%s\n' "tokuly.social.v1.DeleteCircleResponse" ;;
    tokuly.social.v1.CircleService/ReorderCircles) printf '%s\n' "tokuly.social.v1.ReorderCirclesResponse" ;;
    tokuly.social.v1.CircleService/AddCircleMembers) printf '%s\n' "tokuly.social.v1.AddCircleMembersResponse" ;;
    tokuly.social.v1.CircleService/RemoveCircleMembers) printf '%s\n' "tokuly.social.v1.RemoveCircleMembersResponse" ;;
    tokuly.social.v1.CircleService/ListCircleMembers) printf '%s\n' "tokuly.social.v1.ListCircleMembersResponse" ;;
    tokuly.social.v1.CircleService/ListCircleCandidates) printf '%s\n' "tokuly.social.v1.ListCircleCandidatesResponse" ;;
    tokuly.social.v1.FollowService/Follow) printf '%s\n' "tokuly.social.v1.FollowResponse" ;;
    tokuly.social.v1.FollowService/Unfollow) printf '%s\n' "tokuly.social.v1.UnfollowResponse" ;;
    tokuly.social.v1.FollowService/RemoveFollower) printf '%s\n' "tokuly.social.v1.RemoveFollowerResponse" ;;
    tokuly.social.v1.FollowService/ListFollowRequests) printf '%s\n' "tokuly.social.v1.ListFollowRequestsResponse" ;;
    tokuly.social.v1.FollowService/RespondFollowRequest) printf '%s\n' "tokuly.social.v1.RespondFollowRequestResponse" ;;
    tokuly.social.v1.FollowService/CancelFollowRequest) printf '%s\n' "tokuly.social.v1.CancelFollowRequestResponse" ;;
    tokuly.social.v1.FollowService/ListFollows) printf '%s\n' "tokuly.social.v1.ListFollowsResponse" ;;
    tokuly.social.v1.FollowService/GetFollowSummary) printf '%s\n' "tokuly.social.v1.GetFollowSummaryResponse" ;;
    tokuly.social.v1.FollowService/UpdateFollowPrefs) printf '%s\n' "tokuly.social.v1.UpdateFollowPrefsResponse" ;;
    tokuly.social.v1.FollowService/GetFollowSettings) printf '%s\n' "tokuly.social.v1.GetFollowSettingsResponse" ;;
    tokuly.social.v1.FollowService/UpdateFollowSettings) printf '%s\n' "tokuly.social.v1.UpdateFollowSettingsResponse" ;;
    tokuly.social.v1.FollowService/ListFollowSuggestions) printf '%s\n' "tokuly.social.v1.ListFollowSuggestionsResponse" ;;
    tokuly.social.v1.FollowService/DismissFollowSuggestion) printf '%s\n' "tokuly.social.v1.DismissFollowSuggestionResponse" ;;
    tokuly.social.v1.FriendService/SendFriendRequest) printf '%s\n' "tokuly.social.v1.SendFriendRequestResponse" ;;
    tokuly.social.v1.FriendService/CancelFriendRequest) printf '%s\n' "tokuly.social.v1.CancelFriendRequestResponse" ;;
    tokuly.social.v1.FriendService/RespondFriendRequest) printf '%s\n' "tokuly.social.v1.RespondFriendRequestResponse" ;;
    tokuly.social.v1.FriendService/ListFriendRequests) printf '%s\n' "tokuly.social.v1.ListFriendRequestsResponse" ;;
    tokuly.social.v1.FriendService/ListFriends) printf '%s\n' "tokuly.social.v1.ListFriendsResponse" ;;
    tokuly.social.v1.FriendService/RemoveFriend) printf '%s\n' "tokuly.social.v1.RemoveFriendResponse" ;;
    tokuly.social.v1.FriendService/GetFriendship) printf '%s\n' "tokuly.social.v1.GetFriendshipResponse" ;;
    tokuly.social.v1.FriendService/UpdateFriendPrefs) printf '%s\n' "tokuly.social.v1.UpdateFriendPrefsResponse" ;;
    tokuly.social.v1.FriendService/ListBestFriends) printf '%s\n' "tokuly.social.v1.ListBestFriendsResponse" ;;
    tokuly.social.v1.FriendService/ListSuggestions) printf '%s\n' "tokuly.social.v1.ListSuggestionsResponse" ;;
    tokuly.social.v1.FriendService/DismissSuggestion) printf '%s\n' "tokuly.social.v1.DismissSuggestionResponse" ;;
    tokuly.social.v1.FriendService/MatchContacts) printf '%s\n' "tokuly.social.v1.MatchContactsResponse" ;;
    tokuly.social.v1.FriendService/BlockUser) printf '%s\n' "tokuly.social.v1.BlockUserResponse" ;;
    tokuly.social.v1.FriendService/UnblockUser) printf '%s\n' "tokuly.social.v1.UnblockUserResponse" ;;
    tokuly.social.v1.FriendService/ListBlockedUsers) printf '%s\n' "tokuly.social.v1.ListBlockedUsersResponse" ;;
    tokuly.social.v1.FriendService/GetMyInvite) printf '%s\n' "tokuly.social.v1.GetMyInviteResponse" ;;
    tokuly.social.v1.FriendService/ResetMyInvite) printf '%s\n' "tokuly.social.v1.ResetMyInviteResponse" ;;
    tokuly.social.v1.FriendService/ResolveInvite) printf '%s\n' "tokuly.social.v1.ResolveInviteResponse" ;;
    tokuly.social.v1.FriendService/ListIntros) printf '%s\n' "tokuly.social.v1.ListIntrosResponse" ;;
    tokuly.social.v1.FriendService/DiscoverNearby) printf '%s\n' "tokuly.social.v1.DiscoverNearbyResponse" ;;
    tokuly.social.v1.InteractionService/Bump) printf '%s\n' "tokuly.social.v1.BumpResponse" ;;
    tokuly.social.v1.InteractionService/ListBumps) printf '%s\n' "tokuly.social.v1.ListBumpsResponse" ;;
    tokuly.social.v1.InteractionService/Buzz) printf '%s\n' "tokuly.social.v1.BuzzResponse" ;;
    tokuly.social.v1.InteractionService/Knock) printf '%s\n' "tokuly.social.v1.KnockResponse" ;;
    tokuly.social.v1.InteractionService/SendMapReaction) printf '%s\n' "tokuly.social.v1.SendMapReactionResponse" ;;
    tokuly.social.v1.InteractionService/ListPendingMapReactions) printf '%s\n' "tokuly.social.v1.ListPendingMapReactionsResponse" ;;
    tokuly.social.v1.InteractionService/AckMapReactions) printf '%s\n' "tokuly.social.v1.AckMapReactionsResponse" ;;
    tokuly.social.v1.InteractionService/RecordMapView) printf '%s\n' "tokuly.social.v1.RecordMapViewResponse" ;;
    tokuly.social.v1.InteractionService/GetMapViews) printf '%s\n' "tokuly.social.v1.GetMapViewsResponse" ;;
    tokuly.spaces.v1.HangoutService/CreateHangout) printf '%s\n' "tokuly.spaces.v1.CreateHangoutResponse" ;;
    tokuly.spaces.v1.HangoutService/UpdateHangout) printf '%s\n' "tokuly.spaces.v1.UpdateHangoutResponse" ;;
    tokuly.spaces.v1.HangoutService/DeleteHangout) printf '%s\n' "tokuly.spaces.v1.DeleteHangoutResponse" ;;
    tokuly.spaces.v1.HangoutService/GetHangout) printf '%s\n' "tokuly.spaces.v1.GetHangoutResponse" ;;
    tokuly.spaces.v1.HangoutService/ListHangouts) printf '%s\n' "tokuly.spaces.v1.ListHangoutsResponse" ;;
    tokuly.spaces.v1.HangoutService/InviteToHangout) printf '%s\n' "tokuly.spaces.v1.InviteToHangoutResponse" ;;
    tokuly.spaces.v1.HangoutService/RespondToHangoutInvite) printf '%s\n' "tokuly.spaces.v1.RespondToHangoutInviteResponse" ;;
    tokuly.spaces.v1.HangoutService/RemoveHangoutMember) printf '%s\n' "tokuly.spaces.v1.RemoveHangoutMemberResponse" ;;
    tokuly.spaces.v1.HangoutService/QuitHangout) printf '%s\n' "tokuly.spaces.v1.QuitHangoutResponse" ;;
    tokuly.spaces.v1.HangoutService/TransferHangout) printf '%s\n' "tokuly.spaces.v1.TransferHangoutResponse" ;;
    tokuly.spaces.v1.HangoutService/SetHangoutMuted) printf '%s\n' "tokuly.spaces.v1.SetHangoutMutedResponse" ;;
    tokuly.spaces.v1.HangoutService/JoinHangout) printf '%s\n' "tokuly.spaces.v1.JoinHangoutResponse" ;;
    tokuly.spaces.v1.HangoutService/LeaveHangout) printf '%s\n' "tokuly.spaces.v1.LeaveHangoutResponse" ;;
    tokuly.spaces.v1.SpaceService/GetSpacesConfig) printf '%s\n' "tokuly.spaces.v1.GetSpacesConfigResponse" ;;
    tokuly.spaces.v1.SpaceService/CreateSpace) printf '%s\n' "tokuly.spaces.v1.CreateSpaceResponse" ;;
    tokuly.spaces.v1.SpaceService/UpdateSpace) printf '%s\n' "tokuly.spaces.v1.UpdateSpaceResponse" ;;
    tokuly.spaces.v1.SpaceService/StartSpace) printf '%s\n' "tokuly.spaces.v1.StartSpaceResponse" ;;
    tokuly.spaces.v1.SpaceService/CancelSpace) printf '%s\n' "tokuly.spaces.v1.CancelSpaceResponse" ;;
    tokuly.spaces.v1.SpaceService/EndSpace) printf '%s\n' "tokuly.spaces.v1.EndSpaceResponse" ;;
    tokuly.spaces.v1.SpaceService/DeleteSpace) printf '%s\n' "tokuly.spaces.v1.DeleteSpaceResponse" ;;
    tokuly.spaces.v1.SpaceService/GetSpace) printf '%s\n' "tokuly.spaces.v1.GetSpaceResponse" ;;
    tokuly.spaces.v1.SpaceService/JoinSpace) printf '%s\n' "tokuly.spaces.v1.JoinSpaceResponse" ;;
    tokuly.spaces.v1.SpaceService/LeaveSpace) printf '%s\n' "tokuly.spaces.v1.LeaveSpaceResponse" ;;
    tokuly.spaces.v1.SpaceService/ListParticipants) printf '%s\n' "tokuly.spaces.v1.ListParticipantsResponse" ;;
    tokuly.spaces.v1.SpaceService/SetHandRaised) printf '%s\n' "tokuly.spaces.v1.SetHandRaisedResponse" ;;
    tokuly.spaces.v1.SpaceService/InviteToStage) printf '%s\n' "tokuly.spaces.v1.InviteToStageResponse" ;;
    tokuly.spaces.v1.SpaceService/RespondToStageInvite) printf '%s\n' "tokuly.spaces.v1.RespondToStageInviteResponse" ;;
    tokuly.spaces.v1.SpaceService/MoveToAudience) printf '%s\n' "tokuly.spaces.v1.MoveToAudienceResponse" ;;
    tokuly.spaces.v1.SpaceService/SetCohost) printf '%s\n' "tokuly.spaces.v1.SetCohostResponse" ;;
    tokuly.spaces.v1.SpaceService/TransferHost) printf '%s\n' "tokuly.spaces.v1.TransferHostResponse" ;;
    tokuly.spaces.v1.SpaceService/MuteSpeaker) printf '%s\n' "tokuly.spaces.v1.MuteSpeakerResponse" ;;
    tokuly.spaces.v1.SpaceService/RemoveParticipant) printf '%s\n' "tokuly.spaces.v1.RemoveParticipantResponse" ;;
    tokuly.spaces.v1.SpaceService/UnbanUser) printf '%s\n' "tokuly.spaces.v1.UnbanUserResponse" ;;
    tokuly.spaces.v1.SpaceService/ListBans) printf '%s\n' "tokuly.spaces.v1.ListBansResponse" ;;
    tokuly.spaces.v1.SpaceService/SendReaction) printf '%s\n' "tokuly.spaces.v1.SendReactionResponse" ;;
    tokuly.spaces.v1.SpaceService/SetPin) printf '%s\n' "tokuly.spaces.v1.SetPinResponse" ;;
    tokuly.spaces.v1.SpaceService/InviteToSpace) printf '%s\n' "tokuly.spaces.v1.InviteToSpaceResponse" ;;
    tokuly.spaces.v1.SpaceService/RevokeSpaceInvite) printf '%s\n' "tokuly.spaces.v1.RevokeSpaceInviteResponse" ;;
    tokuly.spaces.v1.SpaceService/ListSpaceInvites) printf '%s\n' "tokuly.spaces.v1.ListSpaceInvitesResponse" ;;
    tokuly.spaces.v1.SpaceService/SetReminder) printf '%s\n' "tokuly.spaces.v1.SetReminderResponse" ;;
    tokuly.spaces.v1.SpaceService/ListLiveSpaces) printf '%s\n' "tokuly.spaces.v1.ListLiveSpacesResponse" ;;
    tokuly.spaces.v1.SpaceService/ListUpcomingSpaces) printf '%s\n' "tokuly.spaces.v1.ListUpcomingSpacesResponse" ;;
    tokuly.spaces.v1.SpaceService/ListMySpaces) printf '%s\n' "tokuly.spaces.v1.ListMySpacesResponse" ;;
    tokuly.spaces.v1.SpaceService/ListPopularTags) printf '%s\n' "tokuly.spaces.v1.ListPopularTagsResponse" ;;
    tokuly.spaces.v1.SpaceService/ListFriendsInRooms) printf '%s\n' "tokuly.spaces.v1.ListFriendsInRoomsResponse" ;;
    tokuly.stamp.v1.StampLibraryService/GetLibrary) printf '%s\n' "tokuly.stamp.v1.GetLibraryResponse" ;;
    tokuly.stamp.v1.StampLibraryService/ListInstalledPacks) printf '%s\n' "tokuly.stamp.v1.ListInstalledPacksResponse" ;;
    tokuly.stamp.v1.StampLibraryService/InstallPack) printf '%s\n' "tokuly.stamp.v1.InstallPackResponse" ;;
    tokuly.stamp.v1.StampLibraryService/UninstallPack) printf '%s\n' "tokuly.stamp.v1.UninstallPackResponse" ;;
    tokuly.stamp.v1.StampLibraryService/ReorderInstalledPacks) printf '%s\n' "tokuly.stamp.v1.ReorderInstalledPacksResponse" ;;
    tokuly.stamp.v1.StampLibraryService/PurchasePack) printf '%s\n' "tokuly.stamp.v1.PurchasePackResponse" ;;
    tokuly.stamp.v1.StampLibraryService/ListPurchasedPacks) printf '%s\n' "tokuly.stamp.v1.ListPurchasedPacksResponse" ;;
    tokuly.stamp.v1.StampLibraryService/ListFavoriteStamps) printf '%s\n' "tokuly.stamp.v1.ListFavoriteStampsResponse" ;;
    tokuly.stamp.v1.StampLibraryService/FavoriteStamp) printf '%s\n' "tokuly.stamp.v1.FavoriteStampResponse" ;;
    tokuly.stamp.v1.StampLibraryService/UnfavoriteStamp) printf '%s\n' "tokuly.stamp.v1.UnfavoriteStampResponse" ;;
    tokuly.stamp.v1.StampLibraryService/ListRecentStamps) printf '%s\n' "tokuly.stamp.v1.ListRecentStampsResponse" ;;
    tokuly.stamp.v1.StampLibraryService/ClearRecentStamps) printf '%s\n' "tokuly.stamp.v1.ClearRecentStampsResponse" ;;
    tokuly.stamp.v1.StampLibraryService/SaveStamp) printf '%s\n' "tokuly.stamp.v1.SaveStampResponse" ;;
    tokuly.stamp.v1.StampLibraryService/CutOutSubject) printf '%s\n' "tokuly.stamp.v1.CutOutSubjectResponse" ;;
    tokuly.stamp.v1.StampLibraryService/CreatePersonalStamp) printf '%s\n' "tokuly.stamp.v1.CreatePersonalStampResponse" ;;
    tokuly.stamp.v1.StampLibraryService/ListPersonalStamps) printf '%s\n' "tokuly.stamp.v1.ListPersonalStampsResponse" ;;
    tokuly.stamp.v1.StampLibraryService/UpdatePersonalStamp) printf '%s\n' "tokuly.stamp.v1.UpdatePersonalStampResponse" ;;
    tokuly.stamp.v1.StampLibraryService/DeletePersonalStamp) printf '%s\n' "tokuly.stamp.v1.DeletePersonalStampResponse" ;;
    tokuly.stamp.v1.StampLibraryService/ReorderPersonalStamps) printf '%s\n' "tokuly.stamp.v1.ReorderPersonalStampsResponse" ;;
    tokuly.stamp.v1.StampLibraryService/SearchLibraryStamps) printf '%s\n' "tokuly.stamp.v1.SearchLibraryStampsResponse" ;;
    tokuly.stamp.v1.StampLibraryService/ListUsageLog) printf '%s\n' "tokuly.stamp.v1.ListUsageLogResponse" ;;
    tokuly.stamp.v1.StampReviewService/ListReviewQueue) printf '%s\n' "tokuly.stamp.v1.ListReviewQueueResponse" ;;
    tokuly.stamp.v1.StampReviewService/ApprovePack) printf '%s\n' "tokuly.stamp.v1.ApprovePackResponse" ;;
    tokuly.stamp.v1.StampReviewService/RejectPack) printf '%s\n' "tokuly.stamp.v1.RejectPackResponse" ;;
    tokuly.stamp.v1.StampReviewService/SetCreatorTrusted) printf '%s\n' "tokuly.stamp.v1.SetCreatorTrustedResponse" ;;
    tokuly.stamp.v1.StampReviewService/GetCreatorTrusted) printf '%s\n' "tokuly.stamp.v1.GetCreatorTrustedResponse" ;;
    tokuly.stamp.v1.StampReviewService/SetPackFeatured) printf '%s\n' "tokuly.stamp.v1.SetPackFeaturedResponse" ;;
    tokuly.stamp.v1.StampStoreService/GetStoreHome) printf '%s\n' "tokuly.stamp.v1.GetStoreHomeResponse" ;;
    tokuly.stamp.v1.StampStoreService/ListStorePacks) printf '%s\n' "tokuly.stamp.v1.ListStorePacksResponse" ;;
    tokuly.stamp.v1.StampStoreService/SearchPacks) printf '%s\n' "tokuly.stamp.v1.SearchPacksResponse" ;;
    tokuly.stamp.v1.StampStoreService/ListPopularTags) printf '%s\n' "tokuly.stamp.v1.ListPopularTagsResponse" ;;
    tokuly.stamp.v1.StampStoreService/ListCreatorPacks) printf '%s\n' "tokuly.stamp.v1.ListCreatorPacksResponse" ;;
    tokuly.stamp.v1.StampStoreService/GetPack) printf '%s\n' "tokuly.stamp.v1.GetPackResponse" ;;
    tokuly.stamp.v1.StampStoreService/GetStamp) printf '%s\n' "tokuly.stamp.v1.GetStampResponse" ;;
    tokuly.stamp.v1.StampStudioService/GetCreatorProfile) printf '%s\n' "tokuly.stamp.v1.GetCreatorProfileResponse" ;;
    tokuly.stamp.v1.StampStudioService/ListMyPacks) printf '%s\n' "tokuly.stamp.v1.ListMyPacksResponse" ;;
    tokuly.stamp.v1.StampStudioService/CreatePack) printf '%s\n' "tokuly.stamp.v1.CreatePackResponse" ;;
    tokuly.stamp.v1.StampStudioService/UpdatePack) printf '%s\n' "tokuly.stamp.v1.UpdatePackResponse" ;;
    tokuly.stamp.v1.StampStudioService/DeletePack) printf '%s\n' "tokuly.stamp.v1.DeletePackResponse" ;;
    tokuly.stamp.v1.StampStudioService/AddStamps) printf '%s\n' "tokuly.stamp.v1.AddStampsResponse" ;;
    tokuly.stamp.v1.StampStudioService/UpdateStamp) printf '%s\n' "tokuly.stamp.v1.UpdateStampResponse" ;;
    tokuly.stamp.v1.StampStudioService/RemoveStamp) printf '%s\n' "tokuly.stamp.v1.RemoveStampResponse" ;;
    tokuly.stamp.v1.StampStudioService/ReorderStamps) printf '%s\n' "tokuly.stamp.v1.ReorderStampsResponse" ;;
    tokuly.stamp.v1.StampStudioService/SubmitPack) printf '%s\n' "tokuly.stamp.v1.SubmitPackResponse" ;;
    tokuly.stamp.v1.StampStudioService/UnpublishPack) printf '%s\n' "tokuly.stamp.v1.UnpublishPackResponse" ;;
    tokuly.stamp.v1.StampStudioService/GetPackStats) printf '%s\n' "tokuly.stamp.v1.GetPackStatsResponse" ;;
    tokuly.video.v1.ChannelService/CreateChannel) printf '%s\n' "tokuly.video.v1.CreateChannelResponse" ;;
    tokuly.video.v1.ChannelService/UpdateChannel) printf '%s\n' "tokuly.video.v1.UpdateChannelResponse" ;;
    tokuly.video.v1.ChannelService/DeleteChannel) printf '%s\n' "tokuly.video.v1.DeleteChannelResponse" ;;
    tokuly.video.v1.ChannelService/ListMyChannels) printf '%s\n' "tokuly.video.v1.ListMyChannelsResponse" ;;
    tokuly.video.v1.ChannelService/SetDefaultChannel) printf '%s\n' "tokuly.video.v1.SetDefaultChannelResponse" ;;
    tokuly.video.v1.ChannelService/CheckChannelHandle) printf '%s\n' "tokuly.video.v1.CheckChannelHandleResponse" ;;
    tokuly.video.v1.ChannelService/GetChannel) printf '%s\n' "tokuly.video.v1.GetChannelResponse" ;;
    tokuly.video.v1.ChannelService/GetChannelPage) printf '%s\n' "tokuly.video.v1.GetChannelPageResponse" ;;
    tokuly.video.v1.ChannelService/ListChannelVideos) printf '%s\n' "tokuly.video.v1.ListChannelVideosResponse" ;;
    tokuly.video.v1.ChannelService/Subscribe) printf '%s\n' "tokuly.video.v1.SubscribeResponse" ;;
    tokuly.video.v1.ChannelService/Unsubscribe) printf '%s\n' "tokuly.video.v1.UnsubscribeResponse" ;;
    tokuly.video.v1.ChannelService/ListSubscriptions) printf '%s\n' "tokuly.video.v1.ListSubscriptionsResponse" ;;
    tokuly.video.v1.ChannelService/ListSubscribers) printf '%s\n' "tokuly.video.v1.ListSubscribersResponse" ;;
    tokuly.video.v1.ChannelService/ListRecommendedChannels) printf '%s\n' "tokuly.video.v1.ListRecommendedChannelsResponse" ;;
    tokuly.video.v1.PlaybackService/StartPlayback) printf '%s\n' "tokuly.video.v1.StartPlaybackResponse" ;;
    tokuly.video.v1.PlaybackService/ReportPlayback) printf '%s\n' "tokuly.video.v1.ReportPlaybackResponse" ;;
    tokuly.video.v1.PlaybackService/ListWatchHistory) printf '%s\n' "tokuly.video.v1.ListWatchHistoryResponse" ;;
    tokuly.video.v1.PlaybackService/RemoveWatchHistoryItem) printf '%s\n' "tokuly.video.v1.RemoveWatchHistoryItemResponse" ;;
    tokuly.video.v1.PlaybackService/ClearWatchHistory) printf '%s\n' "tokuly.video.v1.ClearWatchHistoryResponse" ;;
    tokuly.video.v1.PlaybackService/GetWatchHistorySettings) printf '%s\n' "tokuly.video.v1.GetWatchHistorySettingsResponse" ;;
    tokuly.video.v1.PlaybackService/SetWatchHistoryPaused) printf '%s\n' "tokuly.video.v1.SetWatchHistoryPausedResponse" ;;
    tokuly.video.v1.PlaylistService/CreatePlaylist) printf '%s\n' "tokuly.video.v1.CreatePlaylistResponse" ;;
    tokuly.video.v1.PlaylistService/UpdatePlaylist) printf '%s\n' "tokuly.video.v1.UpdatePlaylistResponse" ;;
    tokuly.video.v1.PlaylistService/DeletePlaylist) printf '%s\n' "tokuly.video.v1.DeletePlaylistResponse" ;;
    tokuly.video.v1.PlaylistService/GetPlaylist) printf '%s\n' "tokuly.video.v1.GetPlaylistResponse" ;;
    tokuly.video.v1.PlaylistService/ListMyPlaylists) printf '%s\n' "tokuly.video.v1.ListMyPlaylistsResponse" ;;
    tokuly.video.v1.PlaylistService/ListChannelPlaylists) printf '%s\n' "tokuly.video.v1.ListChannelPlaylistsResponse" ;;
    tokuly.video.v1.PlaylistService/ListPlaylistItems) printf '%s\n' "tokuly.video.v1.ListPlaylistItemsResponse" ;;
    tokuly.video.v1.PlaylistService/AddPlaylistItem) printf '%s\n' "tokuly.video.v1.AddPlaylistItemResponse" ;;
    tokuly.video.v1.PlaylistService/RemovePlaylistItem) printf '%s\n' "tokuly.video.v1.RemovePlaylistItemResponse" ;;
    tokuly.video.v1.PlaylistService/MovePlaylistItem) printf '%s\n' "tokuly.video.v1.MovePlaylistItemResponse" ;;
    tokuly.video.v1.StudioAnalyticsService/GetChannelAnalytics) printf '%s\n' "tokuly.video.v1.GetChannelAnalyticsResponse" ;;
    tokuly.video.v1.StudioAnalyticsService/GetVideoAnalytics) printf '%s\n' "tokuly.video.v1.GetVideoAnalyticsResponse" ;;
    tokuly.video.v1.StudioAnalyticsService/GetRealtimeAnalytics) printf '%s\n' "tokuly.video.v1.GetRealtimeAnalyticsResponse" ;;
    tokuly.video.v1.VideoFeedService/GetHomeFeed) printf '%s\n' "tokuly.video.v1.GetHomeFeedResponse" ;;
    tokuly.video.v1.VideoFeedService/GetSubscriptionsFeed) printf '%s\n' "tokuly.video.v1.GetSubscriptionsFeedResponse" ;;
    tokuly.video.v1.VideoFeedService/ListTrending) printf '%s\n' "tokuly.video.v1.ListTrendingResponse" ;;
    tokuly.video.v1.VideoFeedService/ListRelatedVideos) printf '%s\n' "tokuly.video.v1.ListRelatedVideosResponse" ;;
    tokuly.video.v1.VideoFeedService/MarkNotInterested) printf '%s\n' "tokuly.video.v1.MarkNotInterestedResponse" ;;
    tokuly.video.v1.VideoFeedService/UndoNotInterested) printf '%s\n' "tokuly.video.v1.UndoNotInterestedResponse" ;;
    tokuly.video.v1.VideoService/CreateVideo) printf '%s\n' "tokuly.video.v1.CreateVideoResponse" ;;
    tokuly.video.v1.VideoService/UpdateVideo) printf '%s\n' "tokuly.video.v1.UpdateVideoResponse" ;;
    tokuly.video.v1.VideoService/PublishVideo) printf '%s\n' "tokuly.video.v1.PublishVideoResponse" ;;
    tokuly.video.v1.VideoService/UnpublishVideo) printf '%s\n' "tokuly.video.v1.UnpublishVideoResponse" ;;
    tokuly.video.v1.VideoService/DeleteVideo) printf '%s\n' "tokuly.video.v1.DeleteVideoResponse" ;;
    tokuly.video.v1.VideoService/GetVideo) printf '%s\n' "tokuly.video.v1.GetVideoResponse" ;;
    tokuly.video.v1.VideoService/BatchGetVideos) printf '%s\n' "tokuly.video.v1.BatchGetVideosResponse" ;;
    tokuly.video.v1.VideoService/ListStudioVideos) printf '%s\n' "tokuly.video.v1.ListStudioVideosResponse" ;;
    tokuly.video.v1.VideoService/RateVideo) printf '%s\n' "tokuly.video.v1.RateVideoResponse" ;;
    tokuly.video.v1.VideoService/SuggestGames) printf '%s\n' "tokuly.video.v1.SuggestGamesResponse" ;;
    tokuly.video.v1.VideoService/AddSubtitle) printf '%s\n' "tokuly.video.v1.AddSubtitleResponse" ;;
    tokuly.video.v1.VideoService/UpdateSubtitle) printf '%s\n' "tokuly.video.v1.UpdateSubtitleResponse" ;;
    tokuly.video.v1.VideoService/DeleteSubtitle) printf '%s\n' "tokuly.video.v1.DeleteSubtitleResponse" ;;
    tokuly.video.v1.VideoService/ListSubtitles) printf '%s\n' "tokuly.video.v1.ListSubtitlesResponse" ;;
    tokuly.video.v1.WatchPartyService/CreateParty) printf '%s\n' "tokuly.video.v1.CreatePartyResponse" ;;
    tokuly.video.v1.WatchPartyService/PreviewParty) printf '%s\n' "tokuly.video.v1.PreviewPartyResponse" ;;
    tokuly.video.v1.WatchPartyService/JoinParty) printf '%s\n' "tokuly.video.v1.JoinPartyResponse" ;;
    tokuly.video.v1.WatchPartyService/GetParty) printf '%s\n' "tokuly.video.v1.GetPartyResponse" ;;
    tokuly.video.v1.WatchPartyService/HeartbeatParty) printf '%s\n' "tokuly.video.v1.HeartbeatPartyResponse" ;;
    tokuly.video.v1.WatchPartyService/LeaveParty) printf '%s\n' "tokuly.video.v1.LeavePartyResponse" ;;
    tokuly.video.v1.WatchPartyService/SetPartyPlayback) printf '%s\n' "tokuly.video.v1.SetPartyPlaybackResponse" ;;
    tokuly.video.v1.WatchPartyService/SetPartyVideo) printf '%s\n' "tokuly.video.v1.SetPartyVideoResponse" ;;
    tokuly.video.v1.WatchPartyService/SetPartyMemberRole) printf '%s\n' "tokuly.video.v1.SetPartyMemberRoleResponse" ;;
    tokuly.video.v1.WatchPartyService/RemovePartyMember) printf '%s\n' "tokuly.video.v1.RemovePartyMemberResponse" ;;
    tokuly.video.v1.WatchPartyService/UpdateParty) printf '%s\n' "tokuly.video.v1.UpdatePartyResponse" ;;
    tokuly.video.v1.WatchPartyService/SendPartyMessage) printf '%s\n' "tokuly.video.v1.SendPartyMessageResponse" ;;
    tokuly.video.v1.WatchPartyService/InviteToParty) printf '%s\n' "tokuly.video.v1.InviteToPartyResponse" ;;
    tokuly.video.v1.WatchPartyService/EndParty) printf '%s\n' "tokuly.video.v1.EndPartyResponse" ;;
    tokuly.wallet.v1.EarningsService/GetEarningsSummary) printf '%s\n' "tokuly.wallet.v1.GetEarningsSummaryResponse" ;;
    tokuly.wallet.v1.EarningsService/RequestPayout) printf '%s\n' "tokuly.wallet.v1.RequestPayoutResponse" ;;
    tokuly.wallet.v1.EarningsService/CancelPayoutRequest) printf '%s\n' "tokuly.wallet.v1.CancelPayoutRequestResponse" ;;
    tokuly.wallet.v1.EarningsService/ListPayoutRequests) printf '%s\n' "tokuly.wallet.v1.ListPayoutRequestsResponse" ;;
    tokuly.wallet.v1.WalletAdminService/ListPayoutQueue) printf '%s\n' "tokuly.wallet.v1.ListPayoutQueueResponse" ;;
    tokuly.wallet.v1.WalletAdminService/GetPayoutRequest) printf '%s\n' "tokuly.wallet.v1.GetPayoutRequestResponse" ;;
    tokuly.wallet.v1.WalletAdminService/ApprovePayout) printf '%s\n' "tokuly.wallet.v1.ApprovePayoutResponse" ;;
    tokuly.wallet.v1.WalletAdminService/RejectPayout) printf '%s\n' "tokuly.wallet.v1.RejectPayoutResponse" ;;
    tokuly.wallet.v1.WalletAdminService/MarkPayoutPaid) printf '%s\n' "tokuly.wallet.v1.MarkPayoutPaidResponse" ;;
    tokuly.wallet.v1.WalletAdminService/GetUserWallet) printf '%s\n' "tokuly.wallet.v1.GetUserWalletResponse" ;;
    tokuly.wallet.v1.WalletAdminService/ListUserLedgerEntries) printf '%s\n' "tokuly.wallet.v1.ListUserLedgerEntriesResponse" ;;
    tokuly.wallet.v1.WalletAdminService/AdjustBalance) printf '%s\n' "tokuly.wallet.v1.AdjustBalanceResponse" ;;
    tokuly.wallet.v1.WalletAdminService/ListAdjustments) printf '%s\n' "tokuly.wallet.v1.ListAdjustmentsResponse" ;;
    tokuly.wallet.v1.WalletAdminService/ListAllCoinPackages) printf '%s\n' "tokuly.wallet.v1.ListAllCoinPackagesResponse" ;;
    tokuly.wallet.v1.WalletAdminService/SaveCoinPackage) printf '%s\n' "tokuly.wallet.v1.SaveCoinPackageResponse" ;;
    tokuly.wallet.v1.WalletService/GetBalance) printf '%s\n' "tokuly.wallet.v1.GetBalanceResponse" ;;
    tokuly.wallet.v1.WalletService/ListLedgerEntries) printf '%s\n' "tokuly.wallet.v1.ListLedgerEntriesResponse" ;;
    tokuly.wallet.v1.WalletService/ListCoinPackages) printf '%s\n' "tokuly.wallet.v1.ListCoinPackagesResponse" ;;
    tokuly.wallet.v1.WalletService/StartPurchase) printf '%s\n' "tokuly.wallet.v1.StartPurchaseResponse" ;;
    tokuly.wallet.v1.WalletService/ConfirmPurchase) printf '%s\n' "tokuly.wallet.v1.ConfirmPurchaseResponse" ;;
    tokuly.wallet.v1.WalletService/CancelPurchase) printf '%s\n' "tokuly.wallet.v1.CancelPurchaseResponse" ;;
    tokuly.wallet.v1.WalletService/GetPurchase) printf '%s\n' "tokuly.wallet.v1.GetPurchaseResponse" ;;
    tokuly.wallet.v1.WalletService/ListPurchases) printf '%s\n' "tokuly.wallet.v1.ListPurchasesResponse" ;;
    tokuly.wallet.v1.WalletService/GetDailyBonus) printf '%s\n' "tokuly.wallet.v1.GetDailyBonusResponse" ;;
    tokuly.wallet.v1.WalletService/ClaimDailyBonus) printf '%s\n' "tokuly.wallet.v1.ClaimDailyBonusResponse" ;;
    tokuly.wallet.v1.WalletService/GetSpendingLimit) printf '%s\n' "tokuly.wallet.v1.GetSpendingLimitResponse" ;;
    tokuly.wallet.v1.WalletService/SetSpendingLimit) printf '%s\n' "tokuly.wallet.v1.SetSpendingLimitResponse" ;;
    *) return 1 ;;
  esac
}

tokuly__is_streaming() {
  _tokuly_kind=$(tokuly__rpc_kind "$1" "$2" 2>/dev/null) || return 1
  [ "$_tokuly_kind" != "unary" ]
}

tokuly__rpc_count_for() {
  case "$1" in
    tokuly.admin.v1.AnnouncementService) printf '%d\n' 9 ;;
    tokuly.admin.v1.FeatureFlagService) printf '%d\n' 5 ;;
    tokuly.admin.v1.ModerationService) printf '%d\n' 10 ;;
    tokuly.admin.v1.ServerSettingsService) printf '%d\n' 4 ;;
    tokuly.admin.v1.SystemService) printf '%d\n' 4 ;;
    tokuly.admin.v1.UserAdminService) printf '%d\n' 8 ;;
    tokuly.ask.v1.AskModerationService) printf '%d\n' 6 ;;
    tokuly.ask.v1.ComplimentService) printf '%d\n' 9 ;;
    tokuly.ask.v1.PromptService) printf '%d\n' 12 ;;
    tokuly.ask.v1.QuestionBoxService) printf '%d\n' 19 ;;
    tokuly.chat.v1.AssistAdminService) printf '%d\n' 3 ;;
    tokuly.chat.v1.AssistService) printf '%d\n' 11 ;;
    tokuly.chat.v1.CallService) printf '%d\n' 6 ;;
    tokuly.chat.v1.ConversationService) printf '%d\n' 16 ;;
    tokuly.chat.v1.MessageService) printf '%d\n' 16 ;;
    tokuly.chat.v1.PovService) printf '%d\n' 5 ;;
    tokuly.community.v1.CommunityBoardService) printf '%d\n' 24 ;;
    tokuly.community.v1.CommunityDiscoveryService) printf '%d\n' 5 ;;
    tokuly.community.v1.CommunityEventService) printf '%d\n' 12 ;;
    tokuly.community.v1.CommunityModerationService) printf '%d\n' 14 ;;
    tokuly.community.v1.CommunityService) printf '%d\n' 21 ;;
    tokuly.dev.v1.AppService) printf '%d\n' 7 ;;
    tokuly.dev.v1.AuthorizationService) printf '%d\n' 9 ;;
    tokuly.dev.v1.BotService) printf '%d\n' 13 ;;
    tokuly.dev.v1.MiniAppReviewService) printf '%d\n' 2 ;;
    tokuly.dev.v1.MiniAppService) printf '%d\n' 12 ;;
    tokuly.dev.v1.ReferenceService) printf '%d\n' 2 ;;
    tokuly.dev.v1.TokenService) printf '%d\n' 5 ;;
    tokuly.dev.v1.UsageService) printf '%d\n' 1 ;;
    tokuly.dev.v1.WebhookService) printf '%d\n' 11 ;;
    tokuly.emoji.v1.EmojiAdminService) printf '%d\n' 23 ;;
    tokuly.emoji.v1.EmojiService) printf '%d\n' 14 ;;
    tokuly.emoji.v1.EmojiSubmissionService) printf '%d\n' 6 ;;
    tokuly.engagement.v1.BookmarkService) printf '%d\n' 7 ;;
    tokuly.engagement.v1.CommentModerationService) printf '%d\n' 8 ;;
    tokuly.engagement.v1.CommentService) printf '%d\n' 10 ;;
    tokuly.engagement.v1.EngagementService) printf '%d\n' 4 ;;
    tokuly.engagement.v1.ReactionService) printf '%d\n' 6 ;;
    tokuly.engagement.v1.ReportService) printf '%d\n' 2 ;;
    tokuly.federation.v1.FederationAdminService) printf '%d\n' 3 ;;
    tokuly.federation.v1.FederationService) printf '%d\n' 14 ;;
    tokuly.feed.v1.ActivityService) printf '%d\n' 7 ;;
    tokuly.feed.v1.HomeFeedService) printf '%d\n' 1 ;;
    tokuly.feed.v1.MapStoryService) printf '%d\n' 3 ;;
    tokuly.feed.v1.NewsAdminService) printf '%d\n' 6 ;;
    tokuly.feed.v1.NewsService) printf '%d\n' 9 ;;
    tokuly.feed.v1.RecapService) printf '%d\n' 1 ;;
    tokuly.geo.v1.FootprintService) printf '%d\n' 4 ;;
    tokuly.geo.v1.HistoryService) printf '%d\n' 8 ;;
    tokuly.geo.v1.ImportService) printf '%d\n' 6 ;;
    tokuly.geo.v1.LocationService) printf '%d\n' 13 ;;
    tokuly.geo.v1.PlaceService) printf '%d\n' 13 ;;
    tokuly.geo.v1.SafetyService) printf '%d\n' 7 ;;
    tokuly.geo.v1.TripService) printf '%d\n' 5 ;;
    tokuly.identity.v1.AccountService) printf '%d\n' 27 ;;
    tokuly.identity.v1.AuthService) printf '%d\n' 22 ;;
    tokuly.identity.v1.ProfileService) printf '%d\n' 7 ;;
    tokuly.live.v1.ClipService) printf '%d\n' 5 ;;
    tokuly.live.v1.LiveAnalyticsService) printf '%d\n' 3 ;;
    tokuly.live.v1.LiveChatService) printf '%d\n' 15 ;;
    tokuly.live.v1.LiveGiftService) printf '%d\n' 5 ;;
    tokuly.live.v1.LivePollService) printf '%d\n' 4 ;;
    tokuly.live.v1.LiveStreamService) printf '%d\n' 19 ;;
    tokuly.live.v1.OverlayService) printf '%d\n' 8 ;;
    tokuly.media.v1.MediaService) printf '%d\n' 9 ;;
    tokuly.moments.v1.MomentAdminService) printf '%d\n' 2 ;;
    tokuly.moments.v1.MomentReactionService) printf '%d\n' 6 ;;
    tokuly.moments.v1.MomentService) printf '%d\n' 9 ;;
    tokuly.notes.v1.AntennaService) printf '%d\n' 6 ;;
    tokuly.notes.v1.ClipService) printf '%d\n' 9 ;;
    tokuly.notes.v1.NoteChannelService) printf '%d\n' 14 ;;
    tokuly.notes.v1.NoteDraftService) printf '%d\n' 5 ;;
    tokuly.notes.v1.NoteListService) printf '%d\n' 14 ;;
    tokuly.notes.v1.NoteMuteService) printf '%d\n' 6 ;;
    tokuly.notes.v1.NoteService) printf '%d\n' 32 ;;
    tokuly.notes.v1.StoryService) printf '%d\n' 17 ;;
    tokuly.notify.v1.InboxService) printf '%d\n' 5 ;;
    tokuly.notify.v1.PreferencesService) printf '%d\n' 7 ;;
    tokuly.notify.v1.PushService) printf '%d\n' 5 ;;
    tokuly.plans.v1.AnniversaryService) printf '%d\n' 14 ;;
    tokuly.plans.v1.CalendarService) printf '%d\n' 1 ;;
    tokuly.plans.v1.FreeService) printf '%d\n' 8 ;;
    tokuly.plans.v1.PlanService) printf '%d\n' 20 ;;
    tokuly.plans.v1.PollService) printf '%d\n' 13 ;;
    tokuly.quest.v1.BadgeService) printf '%d\n' 5 ;;
    tokuly.quest.v1.LeaderboardService) printf '%d\n' 4 ;;
    tokuly.quest.v1.MissionService) printf '%d\n' 3 ;;
    tokuly.quest.v1.QuestAdminService) printf '%d\n' 3 ;;
    tokuly.quest.v1.QuestService) printf '%d\n' 6 ;;
    tokuly.quest.v1.StreakService) printf '%d\n' 3 ;;
    tokuly.realtime.v1.RealtimeService) printf '%d\n' 1 ;;
    tokuly.school.v1.AssignmentService) printf '%d\n' 4 ;;
    tokuly.school.v1.ExamService) printf '%d\n' 8 ;;
    tokuly.school.v1.SchoolService) printf '%d\n' 2 ;;
    tokuly.school.v1.StudyRoomService) printf '%d\n' 13 ;;
    tokuly.school.v1.StudyService) printf '%d\n' 18 ;;
    tokuly.school.v1.TimetableService) printf '%d\n' 23 ;;
    tokuly.search.v1.SearchAdminService) printf '%d\n' 9 ;;
    tokuly.search.v1.SearchService) printf '%d\n' 7 ;;
    tokuly.shorts.v1.ShortAnalyticsService) printf '%d\n' 2 ;;
    tokuly.shorts.v1.ShortDiscoveryService) printf '%d\n' 9 ;;
    tokuly.shorts.v1.ShortFeedService) printf '%d\n' 6 ;;
    tokuly.shorts.v1.ShortService) printf '%d\n' 14 ;;
    tokuly.social.v1.CircleService) printf '%d\n' 10 ;;
    tokuly.social.v1.FollowService) printf '%d\n' 13 ;;
    tokuly.social.v1.FriendService) printf '%d\n' 20 ;;
    tokuly.social.v1.InteractionService) printf '%d\n' 9 ;;
    tokuly.spaces.v1.HangoutService) printf '%d\n' 13 ;;
    tokuly.spaces.v1.SpaceService) printf '%d\n' 32 ;;
    tokuly.stamp.v1.StampLibraryService) printf '%d\n' 21 ;;
    tokuly.stamp.v1.StampReviewService) printf '%d\n' 6 ;;
    tokuly.stamp.v1.StampStoreService) printf '%d\n' 7 ;;
    tokuly.stamp.v1.StampStudioService) printf '%d\n' 12 ;;
    tokuly.video.v1.ChannelService) printf '%d\n' 14 ;;
    tokuly.video.v1.PlaybackService) printf '%d\n' 7 ;;
    tokuly.video.v1.PlaylistService) printf '%d\n' 10 ;;
    tokuly.video.v1.StudioAnalyticsService) printf '%d\n' 3 ;;
    tokuly.video.v1.VideoFeedService) printf '%d\n' 6 ;;
    tokuly.video.v1.VideoService) printf '%d\n' 14 ;;
    tokuly.video.v1.WatchPartyService) printf '%d\n' 14 ;;
    tokuly.wallet.v1.EarningsService) printf '%d\n' 4 ;;
    tokuly.wallet.v1.WalletAdminService) printf '%d\n' 11 ;;
    tokuly.wallet.v1.WalletService) printf '%d\n' 12 ;;
    *) return 1 ;;
  esac
}
