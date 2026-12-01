      *> ****************************************************
      *> TOKULY-SERVICES.cpy -- GENERATED FILE. DO NOT EDIT.
      *>
      *> Generated from compiler-validated descriptors via
      *>   sdk/catalog/rpcs.json (NOT from .proto text).
      *> Generator : sdk/cobol/tools/generate_cobol.py
      *> Descriptor: 42e2621cf38ffe1ee17df22abe130112efcfddefbd931aa94551f751dbf63f5d
      *> Services  : 123
      *> RPCs      : 1156 (unary 1152, server-streaming 4)
      *>
      *> Full API coverage: every RPC of every service has
      *> one table row. Use TOKULY-LOOKUP to resolve a
      *> (service, method) pair to its Connect path/kind.
      *> ****************************************************
       01 TOKULY-SERVICE-COUNT    PIC 9(4) VALUE 123.
       01 TOKULY-RPC-COUNT        PIC 9(4) VALUE 1156.
       01 TOKULY-UNARY-COUNT      PIC 9(4) VALUE 1152.
       01 TOKULY-STREAM-COUNT     PIC 9(4) VALUE 4.
      *> Service name constants (numbered: COBOL words stay
      *> short and portable across compilers).
      *>   tokuly.admin.v1.AnnouncementService
       01 TOKULY-SVC-001           PIC X(46) VALUE "tokuly.admin.v1.AnnouncementService".
      *>   tokuly.admin.v1.FeatureFlagService
       01 TOKULY-SVC-002           PIC X(46) VALUE "tokuly.admin.v1.FeatureFlagService".
      *>   tokuly.admin.v1.ModerationService
       01 TOKULY-SVC-003           PIC X(46) VALUE "tokuly.admin.v1.ModerationService".
      *>   tokuly.admin.v1.ServerSettingsService
       01 TOKULY-SVC-004           PIC X(46) VALUE "tokuly.admin.v1.ServerSettingsService".
      *>   tokuly.admin.v1.SystemService
       01 TOKULY-SVC-005           PIC X(46) VALUE "tokuly.admin.v1.SystemService".
      *>   tokuly.admin.v1.UserAdminService
       01 TOKULY-SVC-006           PIC X(46) VALUE "tokuly.admin.v1.UserAdminService".
      *>   tokuly.ask.v1.AskModerationService
       01 TOKULY-SVC-007           PIC X(46) VALUE "tokuly.ask.v1.AskModerationService".
      *>   tokuly.ask.v1.ComplimentService
       01 TOKULY-SVC-008           PIC X(46) VALUE "tokuly.ask.v1.ComplimentService".
      *>   tokuly.ask.v1.PromptService
       01 TOKULY-SVC-009           PIC X(46) VALUE "tokuly.ask.v1.PromptService".
      *>   tokuly.ask.v1.QuestionBoxService
       01 TOKULY-SVC-010           PIC X(46) VALUE "tokuly.ask.v1.QuestionBoxService".
      *>   tokuly.chat.v1.AssistAdminService
       01 TOKULY-SVC-011           PIC X(46) VALUE "tokuly.chat.v1.AssistAdminService".
      *>   tokuly.chat.v1.AssistService
       01 TOKULY-SVC-012           PIC X(46) VALUE "tokuly.chat.v1.AssistService".
      *>   tokuly.chat.v1.CallService
       01 TOKULY-SVC-013           PIC X(46) VALUE "tokuly.chat.v1.CallService".
      *>   tokuly.chat.v1.ConversationService
       01 TOKULY-SVC-014           PIC X(46) VALUE "tokuly.chat.v1.ConversationService".
      *>   tokuly.chat.v1.MessageService
       01 TOKULY-SVC-015           PIC X(46) VALUE "tokuly.chat.v1.MessageService".
      *>   tokuly.chat.v1.PovService
       01 TOKULY-SVC-016           PIC X(46) VALUE "tokuly.chat.v1.PovService".
      *>   tokuly.community.v1.CommunityBoardService
       01 TOKULY-SVC-017           PIC X(46) VALUE "tokuly.community.v1.CommunityBoardService".
      *>   tokuly.community.v1.CommunityDiscoveryService
       01 TOKULY-SVC-018           PIC X(46) VALUE "tokuly.community.v1.CommunityDiscoveryService".
      *>   tokuly.community.v1.CommunityEventService
       01 TOKULY-SVC-019           PIC X(46) VALUE "tokuly.community.v1.CommunityEventService".
      *>   tokuly.community.v1.CommunityModerationService
       01 TOKULY-SVC-020           PIC X(46) VALUE "tokuly.community.v1.CommunityModerationService".
      *>   tokuly.community.v1.CommunityService
       01 TOKULY-SVC-021           PIC X(46) VALUE "tokuly.community.v1.CommunityService".
      *>   tokuly.dev.v1.AppService
       01 TOKULY-SVC-022           PIC X(46) VALUE "tokuly.dev.v1.AppService".
      *>   tokuly.dev.v1.AuthorizationService
       01 TOKULY-SVC-023           PIC X(46) VALUE "tokuly.dev.v1.AuthorizationService".
      *>   tokuly.dev.v1.BotService
       01 TOKULY-SVC-024           PIC X(46) VALUE "tokuly.dev.v1.BotService".
      *>   tokuly.dev.v1.MiniAppReviewService
       01 TOKULY-SVC-025           PIC X(46) VALUE "tokuly.dev.v1.MiniAppReviewService".
      *>   tokuly.dev.v1.MiniAppService
       01 TOKULY-SVC-026           PIC X(46) VALUE "tokuly.dev.v1.MiniAppService".
      *>   tokuly.dev.v1.ReferenceService
       01 TOKULY-SVC-027           PIC X(46) VALUE "tokuly.dev.v1.ReferenceService".
      *>   tokuly.dev.v1.TokenService
       01 TOKULY-SVC-028           PIC X(46) VALUE "tokuly.dev.v1.TokenService".
      *>   tokuly.dev.v1.UsageService
       01 TOKULY-SVC-029           PIC X(46) VALUE "tokuly.dev.v1.UsageService".
      *>   tokuly.dev.v1.WebhookService
       01 TOKULY-SVC-030           PIC X(46) VALUE "tokuly.dev.v1.WebhookService".
      *>   tokuly.emoji.v1.EmojiAdminService
       01 TOKULY-SVC-031           PIC X(46) VALUE "tokuly.emoji.v1.EmojiAdminService".
      *>   tokuly.emoji.v1.EmojiService
       01 TOKULY-SVC-032           PIC X(46) VALUE "tokuly.emoji.v1.EmojiService".
      *>   tokuly.emoji.v1.EmojiSubmissionService
       01 TOKULY-SVC-033           PIC X(46) VALUE "tokuly.emoji.v1.EmojiSubmissionService".
      *>   tokuly.engagement.v1.BookmarkService
       01 TOKULY-SVC-034           PIC X(46) VALUE "tokuly.engagement.v1.BookmarkService".
      *>   tokuly.engagement.v1.CommentModerationService
       01 TOKULY-SVC-035           PIC X(46) VALUE "tokuly.engagement.v1.CommentModerationService".
      *>   tokuly.engagement.v1.CommentService
       01 TOKULY-SVC-036           PIC X(46) VALUE "tokuly.engagement.v1.CommentService".
      *>   tokuly.engagement.v1.EngagementService
       01 TOKULY-SVC-037           PIC X(46) VALUE "tokuly.engagement.v1.EngagementService".
      *>   tokuly.engagement.v1.ReactionService
       01 TOKULY-SVC-038           PIC X(46) VALUE "tokuly.engagement.v1.ReactionService".
      *>   tokuly.engagement.v1.ReportService
       01 TOKULY-SVC-039           PIC X(46) VALUE "tokuly.engagement.v1.ReportService".
      *>   tokuly.federation.v1.FederationAdminService
       01 TOKULY-SVC-040           PIC X(46) VALUE "tokuly.federation.v1.FederationAdminService".
      *>   tokuly.federation.v1.FederationService
       01 TOKULY-SVC-041           PIC X(46) VALUE "tokuly.federation.v1.FederationService".
      *>   tokuly.feed.v1.ActivityService
       01 TOKULY-SVC-042           PIC X(46) VALUE "tokuly.feed.v1.ActivityService".
      *>   tokuly.feed.v1.HomeFeedService
       01 TOKULY-SVC-043           PIC X(46) VALUE "tokuly.feed.v1.HomeFeedService".
      *>   tokuly.feed.v1.MapStoryService
       01 TOKULY-SVC-044           PIC X(46) VALUE "tokuly.feed.v1.MapStoryService".
      *>   tokuly.feed.v1.NewsAdminService
       01 TOKULY-SVC-045           PIC X(46) VALUE "tokuly.feed.v1.NewsAdminService".
      *>   tokuly.feed.v1.NewsService
       01 TOKULY-SVC-046           PIC X(46) VALUE "tokuly.feed.v1.NewsService".
      *>   tokuly.feed.v1.RecapService
       01 TOKULY-SVC-047           PIC X(46) VALUE "tokuly.feed.v1.RecapService".
      *>   tokuly.geo.v1.FootprintService
       01 TOKULY-SVC-048           PIC X(46) VALUE "tokuly.geo.v1.FootprintService".
      *>   tokuly.geo.v1.HistoryService
       01 TOKULY-SVC-049           PIC X(46) VALUE "tokuly.geo.v1.HistoryService".
      *>   tokuly.geo.v1.ImportService
       01 TOKULY-SVC-050           PIC X(46) VALUE "tokuly.geo.v1.ImportService".
      *>   tokuly.geo.v1.LocationService
       01 TOKULY-SVC-051           PIC X(46) VALUE "tokuly.geo.v1.LocationService".
      *>   tokuly.geo.v1.PlaceService
       01 TOKULY-SVC-052           PIC X(46) VALUE "tokuly.geo.v1.PlaceService".
      *>   tokuly.geo.v1.SafetyService
       01 TOKULY-SVC-053           PIC X(46) VALUE "tokuly.geo.v1.SafetyService".
      *>   tokuly.geo.v1.TripService
       01 TOKULY-SVC-054           PIC X(46) VALUE "tokuly.geo.v1.TripService".
      *>   tokuly.identity.v1.AccountService
       01 TOKULY-SVC-055           PIC X(46) VALUE "tokuly.identity.v1.AccountService".
      *>   tokuly.identity.v1.AuthService
       01 TOKULY-SVC-056           PIC X(46) VALUE "tokuly.identity.v1.AuthService".
      *>   tokuly.identity.v1.ProfileService
       01 TOKULY-SVC-057           PIC X(46) VALUE "tokuly.identity.v1.ProfileService".
      *>   tokuly.live.v1.ClipService
       01 TOKULY-SVC-058           PIC X(46) VALUE "tokuly.live.v1.ClipService".
      *>   tokuly.live.v1.LiveAnalyticsService
       01 TOKULY-SVC-059           PIC X(46) VALUE "tokuly.live.v1.LiveAnalyticsService".
      *>   tokuly.live.v1.LiveChatService
       01 TOKULY-SVC-060           PIC X(46) VALUE "tokuly.live.v1.LiveChatService".
      *>   tokuly.live.v1.LiveGiftService
       01 TOKULY-SVC-061           PIC X(46) VALUE "tokuly.live.v1.LiveGiftService".
      *>   tokuly.live.v1.LivePollService
       01 TOKULY-SVC-062           PIC X(46) VALUE "tokuly.live.v1.LivePollService".
      *>   tokuly.live.v1.LiveStreamService
       01 TOKULY-SVC-063           PIC X(46) VALUE "tokuly.live.v1.LiveStreamService".
      *>   tokuly.live.v1.OverlayService
       01 TOKULY-SVC-064           PIC X(46) VALUE "tokuly.live.v1.OverlayService".
      *>   tokuly.media.v1.MediaService
       01 TOKULY-SVC-065           PIC X(46) VALUE "tokuly.media.v1.MediaService".
      *>   tokuly.moments.v1.MomentAdminService
       01 TOKULY-SVC-066           PIC X(46) VALUE "tokuly.moments.v1.MomentAdminService".
      *>   tokuly.moments.v1.MomentReactionService
       01 TOKULY-SVC-067           PIC X(46) VALUE "tokuly.moments.v1.MomentReactionService".
      *>   tokuly.moments.v1.MomentService
       01 TOKULY-SVC-068           PIC X(46) VALUE "tokuly.moments.v1.MomentService".
      *>   tokuly.notes.v1.AntennaService
       01 TOKULY-SVC-069           PIC X(46) VALUE "tokuly.notes.v1.AntennaService".
      *>   tokuly.notes.v1.ClipService
       01 TOKULY-SVC-070           PIC X(46) VALUE "tokuly.notes.v1.ClipService".
      *>   tokuly.notes.v1.NoteChannelService
       01 TOKULY-SVC-071           PIC X(46) VALUE "tokuly.notes.v1.NoteChannelService".
      *>   tokuly.notes.v1.NoteDraftService
       01 TOKULY-SVC-072           PIC X(46) VALUE "tokuly.notes.v1.NoteDraftService".
      *>   tokuly.notes.v1.NoteListService
       01 TOKULY-SVC-073           PIC X(46) VALUE "tokuly.notes.v1.NoteListService".
      *>   tokuly.notes.v1.NoteMuteService
       01 TOKULY-SVC-074           PIC X(46) VALUE "tokuly.notes.v1.NoteMuteService".
      *>   tokuly.notes.v1.NoteService
       01 TOKULY-SVC-075           PIC X(46) VALUE "tokuly.notes.v1.NoteService".
      *>   tokuly.notes.v1.StoryService
       01 TOKULY-SVC-076           PIC X(46) VALUE "tokuly.notes.v1.StoryService".
      *>   tokuly.notify.v1.InboxService
       01 TOKULY-SVC-077           PIC X(46) VALUE "tokuly.notify.v1.InboxService".
      *>   tokuly.notify.v1.PreferencesService
       01 TOKULY-SVC-078           PIC X(46) VALUE "tokuly.notify.v1.PreferencesService".
      *>   tokuly.notify.v1.PushService
       01 TOKULY-SVC-079           PIC X(46) VALUE "tokuly.notify.v1.PushService".
      *>   tokuly.plans.v1.AnniversaryService
       01 TOKULY-SVC-080           PIC X(46) VALUE "tokuly.plans.v1.AnniversaryService".
      *>   tokuly.plans.v1.CalendarService
       01 TOKULY-SVC-081           PIC X(46) VALUE "tokuly.plans.v1.CalendarService".
      *>   tokuly.plans.v1.FreeService
       01 TOKULY-SVC-082           PIC X(46) VALUE "tokuly.plans.v1.FreeService".
      *>   tokuly.plans.v1.PlanService
       01 TOKULY-SVC-083           PIC X(46) VALUE "tokuly.plans.v1.PlanService".
      *>   tokuly.plans.v1.PollService
       01 TOKULY-SVC-084           PIC X(46) VALUE "tokuly.plans.v1.PollService".
      *>   tokuly.quest.v1.BadgeService
       01 TOKULY-SVC-085           PIC X(46) VALUE "tokuly.quest.v1.BadgeService".
      *>   tokuly.quest.v1.LeaderboardService
       01 TOKULY-SVC-086           PIC X(46) VALUE "tokuly.quest.v1.LeaderboardService".
      *>   tokuly.quest.v1.MissionService
       01 TOKULY-SVC-087           PIC X(46) VALUE "tokuly.quest.v1.MissionService".
      *>   tokuly.quest.v1.QuestAdminService
       01 TOKULY-SVC-088           PIC X(46) VALUE "tokuly.quest.v1.QuestAdminService".
      *>   tokuly.quest.v1.QuestService
       01 TOKULY-SVC-089           PIC X(46) VALUE "tokuly.quest.v1.QuestService".
      *>   tokuly.quest.v1.StreakService
       01 TOKULY-SVC-090           PIC X(46) VALUE "tokuly.quest.v1.StreakService".
      *>   tokuly.realtime.v1.RealtimeService
       01 TOKULY-SVC-091           PIC X(46) VALUE "tokuly.realtime.v1.RealtimeService".
      *>   tokuly.school.v1.AssignmentService
       01 TOKULY-SVC-092           PIC X(46) VALUE "tokuly.school.v1.AssignmentService".
      *>   tokuly.school.v1.ExamService
       01 TOKULY-SVC-093           PIC X(46) VALUE "tokuly.school.v1.ExamService".
      *>   tokuly.school.v1.SchoolService
       01 TOKULY-SVC-094           PIC X(46) VALUE "tokuly.school.v1.SchoolService".
      *>   tokuly.school.v1.StudyRoomService
       01 TOKULY-SVC-095           PIC X(46) VALUE "tokuly.school.v1.StudyRoomService".
      *>   tokuly.school.v1.StudyService
       01 TOKULY-SVC-096           PIC X(46) VALUE "tokuly.school.v1.StudyService".
      *>   tokuly.school.v1.TimetableService
       01 TOKULY-SVC-097           PIC X(46) VALUE "tokuly.school.v1.TimetableService".
      *>   tokuly.search.v1.SearchAdminService
       01 TOKULY-SVC-098           PIC X(46) VALUE "tokuly.search.v1.SearchAdminService".
      *>   tokuly.search.v1.SearchService
       01 TOKULY-SVC-099           PIC X(46) VALUE "tokuly.search.v1.SearchService".
      *>   tokuly.shorts.v1.ShortAnalyticsService
       01 TOKULY-SVC-100           PIC X(46) VALUE "tokuly.shorts.v1.ShortAnalyticsService".
      *>   tokuly.shorts.v1.ShortDiscoveryService
       01 TOKULY-SVC-101           PIC X(46) VALUE "tokuly.shorts.v1.ShortDiscoveryService".
      *>   tokuly.shorts.v1.ShortFeedService
       01 TOKULY-SVC-102           PIC X(46) VALUE "tokuly.shorts.v1.ShortFeedService".
      *>   tokuly.shorts.v1.ShortService
       01 TOKULY-SVC-103           PIC X(46) VALUE "tokuly.shorts.v1.ShortService".
      *>   tokuly.social.v1.CircleService
       01 TOKULY-SVC-104           PIC X(46) VALUE "tokuly.social.v1.CircleService".
      *>   tokuly.social.v1.FollowService
       01 TOKULY-SVC-105           PIC X(46) VALUE "tokuly.social.v1.FollowService".
      *>   tokuly.social.v1.FriendService
       01 TOKULY-SVC-106           PIC X(46) VALUE "tokuly.social.v1.FriendService".
      *>   tokuly.social.v1.InteractionService
       01 TOKULY-SVC-107           PIC X(46) VALUE "tokuly.social.v1.InteractionService".
      *>   tokuly.spaces.v1.HangoutService
       01 TOKULY-SVC-108           PIC X(46) VALUE "tokuly.spaces.v1.HangoutService".
      *>   tokuly.spaces.v1.SpaceService
       01 TOKULY-SVC-109           PIC X(46) VALUE "tokuly.spaces.v1.SpaceService".
      *>   tokuly.stamp.v1.StampLibraryService
       01 TOKULY-SVC-110           PIC X(46) VALUE "tokuly.stamp.v1.StampLibraryService".
      *>   tokuly.stamp.v1.StampReviewService
       01 TOKULY-SVC-111           PIC X(46) VALUE "tokuly.stamp.v1.StampReviewService".
      *>   tokuly.stamp.v1.StampStoreService
       01 TOKULY-SVC-112           PIC X(46) VALUE "tokuly.stamp.v1.StampStoreService".
      *>   tokuly.stamp.v1.StampStudioService
       01 TOKULY-SVC-113           PIC X(46) VALUE "tokuly.stamp.v1.StampStudioService".
      *>   tokuly.video.v1.ChannelService
       01 TOKULY-SVC-114           PIC X(46) VALUE "tokuly.video.v1.ChannelService".
      *>   tokuly.video.v1.PlaybackService
       01 TOKULY-SVC-115           PIC X(46) VALUE "tokuly.video.v1.PlaybackService".
      *>   tokuly.video.v1.PlaylistService
       01 TOKULY-SVC-116           PIC X(46) VALUE "tokuly.video.v1.PlaylistService".
      *>   tokuly.video.v1.StudioAnalyticsService
       01 TOKULY-SVC-117           PIC X(46) VALUE "tokuly.video.v1.StudioAnalyticsService".
      *>   tokuly.video.v1.VideoFeedService
       01 TOKULY-SVC-118           PIC X(46) VALUE "tokuly.video.v1.VideoFeedService".
      *>   tokuly.video.v1.VideoService
       01 TOKULY-SVC-119           PIC X(46) VALUE "tokuly.video.v1.VideoService".
      *>   tokuly.video.v1.WatchPartyService
       01 TOKULY-SVC-120           PIC X(46) VALUE "tokuly.video.v1.WatchPartyService".
      *>   tokuly.wallet.v1.EarningsService
       01 TOKULY-SVC-121           PIC X(46) VALUE "tokuly.wallet.v1.EarningsService".
      *>   tokuly.wallet.v1.WalletAdminService
       01 TOKULY-SVC-122           PIC X(46) VALUE "tokuly.wallet.v1.WalletAdminService".
      *>   tokuly.wallet.v1.WalletService
       01 TOKULY-SVC-123           PIC X(46) VALUE "tokuly.wallet.v1.WalletService".
      *> Flat dispatch rows: SERVICE|METHOD|PATH|KIND
       01 TOKULY-RPC-RAW.
          05 FILLER PIC X(161) VALUE "tokuly.admin.v1.AnnouncementService           |ListAnnouncements        |/tokuly.admin.v1.AnnouncementService/ListAnnouncements                 |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.admin.v1.AnnouncementService           |GetAnnouncement          |/tokuly.admin.v1.AnnouncementService/GetAnnouncement                   |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.admin.v1.AnnouncementService           |ListManagedAnnouncements |/tokuly.admin.v1.AnnouncementService/ListManagedAnnouncements          |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.admin.v1.AnnouncementService           |GetManagedAnnouncement   |/tokuly.admin.v1.AnnouncementService/GetManagedAnnouncement            |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.admin.v1.AnnouncementService           |CreateAnnouncement       |/tokuly.admin.v1.AnnouncementService/CreateAnnouncement                |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.admin.v1.AnnouncementService           |UpdateAnnouncement       |/tokuly.admin.v1.AnnouncementService/UpdateAnnouncement                |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.admin.v1.AnnouncementService           |PublishAnnouncement      |/tokuly.admin.v1.AnnouncementService/PublishAnnouncement               |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.admin.v1.AnnouncementService           |UnpublishAnnouncement    |/tokuly.admin.v1.AnnouncementService/UnpublishAnnouncement             |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.admin.v1.AnnouncementService           |DeleteAnnouncement       |/tokuly.admin.v1.AnnouncementService/DeleteAnnouncement                |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.admin.v1.FeatureFlagService            |ListFlags                |/tokuly.admin.v1.FeatureFlagService/ListFlags                          |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.admin.v1.FeatureFlagService            |CreateFlag               |/tokuly.admin.v1.FeatureFlagService/CreateFlag                         |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.admin.v1.FeatureFlagService            |UpdateFlag               |/tokuly.admin.v1.FeatureFlagService/UpdateFlag                         |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.admin.v1.FeatureFlagService            |DeleteFlag               |/tokuly.admin.v1.FeatureFlagService/DeleteFlag                         |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.admin.v1.FeatureFlagService            |EvaluateFlags            |/tokuly.admin.v1.FeatureFlagService/EvaluateFlags                      |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.admin.v1.ModerationService             |ListCases                |/tokuly.admin.v1.ModerationService/ListCases                           |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.admin.v1.ModerationService             |GetCase                  |/tokuly.admin.v1.ModerationService/GetCase                             |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.admin.v1.ModerationService             |GetReportedProfile       |/tokuly.admin.v1.ModerationService/GetReportedProfile                  |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.admin.v1.ModerationService             |ListCaseReports          |/tokuly.admin.v1.ModerationService/ListCaseReports                     |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.admin.v1.ModerationService             |AssignCase               |/tokuly.admin.v1.ModerationService/AssignCase                          |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.admin.v1.ModerationService             |AddCaseNote              |/tokuly.admin.v1.ModerationService/AddCaseNote                         |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.admin.v1.ModerationService             |ResolveCase              |/tokuly.admin.v1.ModerationService/ResolveCase                         |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.admin.v1.ModerationService             |ReopenCase               |/tokuly.admin.v1.ModerationService/ReopenCase                          |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.admin.v1.ModerationService             |TakedownContent          |/tokuly.admin.v1.ModerationService/TakedownContent                     |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.admin.v1.ModerationService             |ListModerationActions    |/tokuly.admin.v1.ModerationService/ListModerationActions               |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.admin.v1.ServerSettingsService         |ListServerSettings       |/tokuly.admin.v1.ServerSettingsService/ListServerSettings              |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.admin.v1.ServerSettingsService         |UpdateServerSetting      |/tokuly.admin.v1.ServerSettingsService/UpdateServerSetting             |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.admin.v1.ServerSettingsService         |ExportServerSettings     |/tokuly.admin.v1.ServerSettingsService/ExportServerSettings            |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.admin.v1.ServerSettingsService         |ListServerSettingChanges |/tokuly.admin.v1.ServerSettingsService/ListServerSettingChanges        |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.admin.v1.SystemService                 |GetServerStats           |/tokuly.admin.v1.SystemService/GetServerStats                          |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.admin.v1.SystemService                 |ListAuditLog             |/tokuly.admin.v1.SystemService/ListAuditLog                            |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.admin.v1.SystemService                 |ListDeadLetters          |/tokuly.admin.v1.SystemService/ListDeadLetters                         |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.admin.v1.SystemService                 |RedriveDeadLetters       |/tokuly.admin.v1.SystemService/RedriveDeadLetters                      |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.admin.v1.UserAdminService              |SearchUsers              |/tokuly.admin.v1.UserAdminService/SearchUsers                          |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.admin.v1.UserAdminService              |GetUser                  |/tokuly.admin.v1.UserAdminService/GetUser                              |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.admin.v1.UserAdminService              |WarnUser                 |/tokuly.admin.v1.UserAdminService/WarnUser                             |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.admin.v1.UserAdminService              |SuspendUser              |/tokuly.admin.v1.UserAdminService/SuspendUser                          |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.admin.v1.UserAdminService              |UnsuspendUser            |/tokuly.admin.v1.UserAdminService/UnsuspendUser                        |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.admin.v1.UserAdminService              |SetUserVerified          |/tokuly.admin.v1.UserAdminService/SetUserVerified                      |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.admin.v1.UserAdminService              |SetUserRoles             |/tokuly.admin.v1.UserAdminService/SetUserRoles                         |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.admin.v1.UserAdminService              |RevokeUserSessions       |/tokuly.admin.v1.UserAdminService/RevokeUserSessions                   |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.ask.v1.AskModerationService            |InspectQuestion          |/tokuly.ask.v1.AskModerationService/InspectQuestion                    |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.ask.v1.AskModerationService            |InspectPromptResponse    |/tokuly.ask.v1.AskModerationService/InspectPromptResponse              |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.ask.v1.AskModerationService            |InspectFlame             |/tokuly.ask.v1.AskModerationService/InspectFlame                       |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.ask.v1.AskModerationService            |ListPollQuestions        |/tokuly.ask.v1.AskModerationService/ListPollQuestions                  |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.ask.v1.AskModerationService            |AddPollQuestion          |/tokuly.ask.v1.AskModerationService/AddPollQuestion                    |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.ask.v1.AskModerationService            |SetPollQuestionEnabled   |/tokuly.ask.v1.AskModerationService/SetPollQuestionEnabled             |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.ask.v1.ComplimentService               |GetRound                 |/tokuly.ask.v1.ComplimentService/GetRound                              |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.ask.v1.ComplimentService               |Vote                     |/tokuly.ask.v1.ComplimentService/Vote                                  |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.ask.v1.ComplimentService               |SkipPoll                 |/tokuly.ask.v1.ComplimentService/SkipPoll                              |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.ask.v1.ComplimentService               |ShufflePoll              |/tokuly.ask.v1.ComplimentService/ShufflePoll                           |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.ask.v1.ComplimentService               |ListFlames               |/tokuly.ask.v1.ComplimentService/ListFlames                            |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.ask.v1.ComplimentService               |GetFlameSummary          |/tokuly.ask.v1.ComplimentService/GetFlameSummary                       |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.ask.v1.ComplimentService               |MarkFlamesSeen           |/tokuly.ask.v1.ComplimentService/MarkFlamesSeen                        |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.ask.v1.ComplimentService               |BuyHint                  |/tokuly.ask.v1.ComplimentService/BuyHint                               |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.ask.v1.ComplimentService               |GetTopFlames             |/tokuly.ask.v1.ComplimentService/GetTopFlames                          |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.ask.v1.PromptService                   |CreatePrompt             |/tokuly.ask.v1.PromptService/CreatePrompt                              |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.ask.v1.PromptService                   |ClosePrompt              |/tokuly.ask.v1.PromptService/ClosePrompt                               |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.ask.v1.PromptService                   |DeletePrompt             |/tokuly.ask.v1.PromptService/DeletePrompt                              |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.ask.v1.PromptService                   |GetPrompt                |/tokuly.ask.v1.PromptService/GetPrompt                                 |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.ask.v1.PromptService                   |ListPrompts              |/tokuly.ask.v1.PromptService/ListPrompts                               |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.ask.v1.PromptService                   |ListFriendPrompts        |/tokuly.ask.v1.PromptService/ListFriendPrompts                         |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.ask.v1.PromptService                   |RespondToPrompt          |/tokuly.ask.v1.PromptService/RespondToPrompt                           |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.ask.v1.PromptService                   |ListPromptResponses      |/tokuly.ask.v1.PromptService/ListPromptResponses                       |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.ask.v1.PromptService                   |ListPublishedResponses   |/tokuly.ask.v1.PromptService/ListPublishedResponses                    |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.ask.v1.PromptService                   |SetResponsePublished     |/tokuly.ask.v1.PromptService/SetResponsePublished                      |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.ask.v1.PromptService                   |ReleaseResponse          |/tokuly.ask.v1.PromptService/ReleaseResponse                           |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.ask.v1.PromptService                   |DeleteResponse           |/tokuly.ask.v1.PromptService/DeleteResponse                            |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.ask.v1.QuestionBoxService              |GetSettings              |/tokuly.ask.v1.QuestionBoxService/GetSettings                          |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.ask.v1.QuestionBoxService              |UpdateSettings           |/tokuly.ask.v1.QuestionBoxService/UpdateSettings                       |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.ask.v1.QuestionBoxService              |GetBox                   |/tokuly.ask.v1.QuestionBoxService/GetBox                               |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.ask.v1.QuestionBoxService              |AskQuestion              |/tokuly.ask.v1.QuestionBoxService/AskQuestion                          |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.ask.v1.QuestionBoxService              |ListAskedQuestions       |/tokuly.ask.v1.QuestionBoxService/ListAskedQuestions                   |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.ask.v1.QuestionBoxService              |WithdrawQuestion         |/tokuly.ask.v1.QuestionBoxService/WithdrawQuestion                     |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.ask.v1.QuestionBoxService              |ListInbox                |/tokuly.ask.v1.QuestionBoxService/ListInbox                            |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.ask.v1.QuestionBoxService              |GetInboxCounts           |/tokuly.ask.v1.QuestionBoxService/GetInboxCounts                       |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.ask.v1.QuestionBoxService              |MarkQuestionsRead        |/tokuly.ask.v1.QuestionBoxService/MarkQuestionsRead                    |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.ask.v1.QuestionBoxService              |MoveQuestion             |/tokuly.ask.v1.QuestionBoxService/MoveQuestion                         |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.ask.v1.QuestionBoxService              |DeleteQuestion           |/tokuly.ask.v1.QuestionBoxService/DeleteQuestion                       |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.ask.v1.QuestionBoxService              |AnswerQuestion           |/tokuly.ask.v1.QuestionBoxService/AnswerQuestion                       |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.ask.v1.QuestionBoxService              |UpdateAnswer             |/tokuly.ask.v1.QuestionBoxService/UpdateAnswer                         |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.ask.v1.QuestionBoxService              |DeleteAnswer             |/tokuly.ask.v1.QuestionBoxService/DeleteAnswer                         |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.ask.v1.QuestionBoxService              |ListAnswers              |/tokuly.ask.v1.QuestionBoxService/ListAnswers                          |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.ask.v1.QuestionBoxService              |GetQuestion              |/tokuly.ask.v1.QuestionBoxService/GetQuestion                          |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.ask.v1.QuestionBoxService              |BlockSender              |/tokuly.ask.v1.QuestionBoxService/BlockSender                          |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.ask.v1.QuestionBoxService              |ListSenderBlocks         |/tokuly.ask.v1.QuestionBoxService/ListSenderBlocks                     |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.ask.v1.QuestionBoxService              |UnblockSender            |/tokuly.ask.v1.QuestionBoxService/UnblockSender                        |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.chat.v1.AssistAdminService             |GetAssistInstance        |/tokuly.chat.v1.AssistAdminService/GetAssistInstance                   |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.chat.v1.AssistAdminService             |UpdateAssistProvider     |/tokuly.chat.v1.AssistAdminService/UpdateAssistProvider                |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.chat.v1.AssistAdminService             |SetDefaultAssistProvider |/tokuly.chat.v1.AssistAdminService/SetDefaultAssistProvider            |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.chat.v1.AssistService                  |RewriteDraft             |/tokuly.chat.v1.AssistService/RewriteDraft                             |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.chat.v1.AssistService                  |SuggestReplies           |/tokuly.chat.v1.AssistService/SuggestReplies                           |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.chat.v1.AssistService                  |TranslateMessage         |/tokuly.chat.v1.AssistService/TranslateMessage                         |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.chat.v1.AssistService                  |GetAssistSettings        |/tokuly.chat.v1.AssistService/GetAssistSettings                        |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.chat.v1.AssistService                  |ChooseAssistProvider     |/tokuly.chat.v1.AssistService/ChooseAssistProvider                     |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.chat.v1.AssistService                  |SetOwnApiKey             |/tokuly.chat.v1.AssistService/SetOwnApiKey                             |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.chat.v1.AssistService                  |RemoveOwnApiKey          |/tokuly.chat.v1.AssistService/RemoveOwnApiKey                          |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.chat.v1.AssistService                  |SetAiMessageConsent      |/tokuly.chat.v1.AssistService/SetAiMessageConsent                      |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.chat.v1.AssistService                  |OpenBotConversation      |/tokuly.chat.v1.AssistService/OpenBotConversation                      |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.chat.v1.AssistService                  |SetBotEnabled            |/tokuly.chat.v1.AssistService/SetBotEnabled                            |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.chat.v1.AssistService                  |SetBotToolAllowed        |/tokuly.chat.v1.AssistService/SetBotToolAllowed                        |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.chat.v1.CallService                    |StartCall                |/tokuly.chat.v1.CallService/StartCall                                  |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.chat.v1.CallService                    |JoinCall                 |/tokuly.chat.v1.CallService/JoinCall                                   |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.chat.v1.CallService                    |DeclineCall              |/tokuly.chat.v1.CallService/DeclineCall                                |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.chat.v1.CallService                    |LeaveCall                |/tokuly.chat.v1.CallService/LeaveCall                                  |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.chat.v1.CallService                    |GetCall                  |/tokuly.chat.v1.CallService/GetCall                                    |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.chat.v1.CallService                    |ListCalls                |/tokuly.chat.v1.CallService/ListCalls                                  |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.chat.v1.ConversationService            |GetCapabilities          |/tokuly.chat.v1.ConversationService/GetCapabilities                    |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.chat.v1.ConversationService            |OpenDirect               |/tokuly.chat.v1.ConversationService/OpenDirect                         |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.chat.v1.ConversationService            |CreateGroup              |/tokuly.chat.v1.ConversationService/CreateGroup                        |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.chat.v1.ConversationService            |GetConversation          |/tokuly.chat.v1.ConversationService/GetConversation                    |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.chat.v1.ConversationService            |ListConversations        |/tokuly.chat.v1.ConversationService/ListConversations                  |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.chat.v1.ConversationService            |UpdateGroup              |/tokuly.chat.v1.ConversationService/UpdateGroup                        |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.chat.v1.ConversationService            |ListMembers              |/tokuly.chat.v1.ConversationService/ListMembers                        |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.chat.v1.ConversationService            |AddMembers               |/tokuly.chat.v1.ConversationService/AddMembers                         |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.chat.v1.ConversationService            |RemoveMember             |/tokuly.chat.v1.ConversationService/RemoveMember                       |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.chat.v1.ConversationService            |SetMemberRole            |/tokuly.chat.v1.ConversationService/SetMemberRole                      |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.chat.v1.ConversationService            |LeaveConversation        |/tokuly.chat.v1.ConversationService/LeaveConversation                  |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.chat.v1.ConversationService            |UpdatePreferences        |/tokuly.chat.v1.ConversationService/UpdatePreferences                  |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.chat.v1.ConversationService            |HideConversation         |/tokuly.chat.v1.ConversationService/HideConversation                   |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.chat.v1.ConversationService            |RespondToRequest         |/tokuly.chat.v1.ConversationService/RespondToRequest                   |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.chat.v1.ConversationService            |MarkRead                 |/tokuly.chat.v1.ConversationService/MarkRead                           |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.chat.v1.ConversationService            |GetUnreadCounts          |/tokuly.chat.v1.ConversationService/GetUnreadCounts                    |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.chat.v1.MessageService                 |SendMessage              |/tokuly.chat.v1.MessageService/SendMessage                             |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.chat.v1.MessageService                 |SendHello                |/tokuly.chat.v1.MessageService/SendHello                               |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.chat.v1.MessageService                 |EditMessage              |/tokuly.chat.v1.MessageService/EditMessage                             |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.chat.v1.MessageService                 |DeleteMessage            |/tokuly.chat.v1.MessageService/DeleteMessage                           |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.chat.v1.MessageService                 |GetMessage               |/tokuly.chat.v1.MessageService/GetMessage                              |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.chat.v1.MessageService                 |ListMessages             |/tokuly.chat.v1.MessageService/ListMessages                            |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.chat.v1.MessageService                 |SearchMessages           |/tokuly.chat.v1.MessageService/SearchMessages                          |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.chat.v1.MessageService                 |ForwardMessages          |/tokuly.chat.v1.MessageService/ForwardMessages                         |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.chat.v1.MessageService                 |AddReaction              |/tokuly.chat.v1.MessageService/AddReaction                             |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.chat.v1.MessageService                 |RemoveReaction           |/tokuly.chat.v1.MessageService/RemoveReaction                          |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.chat.v1.MessageService                 |ListReactions            |/tokuly.chat.v1.MessageService/ListReactions                           |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.chat.v1.MessageService                 |PinMessage               |/tokuly.chat.v1.MessageService/PinMessage                              |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.chat.v1.MessageService                 |UnpinMessage             |/tokuly.chat.v1.MessageService/UnpinMessage                            |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.chat.v1.MessageService                 |ListPinnedMessages       |/tokuly.chat.v1.MessageService/ListPinnedMessages                      |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.chat.v1.MessageService                 |ListReadReceipts         |/tokuly.chat.v1.MessageService/ListReadReceipts                        |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.chat.v1.MessageService                 |ListSharedMedia          |/tokuly.chat.v1.MessageService/ListSharedMedia                         |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.chat.v1.PovService                     |RequestPov               |/tokuly.chat.v1.PovService/RequestPov                                  |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.chat.v1.PovService                     |AnswerPov                |/tokuly.chat.v1.PovService/AnswerPov                                   |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.chat.v1.PovService                     |DeclinePov               |/tokuly.chat.v1.PovService/DeclinePov                                  |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.chat.v1.PovService                     |CancelPov                |/tokuly.chat.v1.PovService/CancelPov                                   |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.chat.v1.PovService                     |SavePov                  |/tokuly.chat.v1.PovService/SavePov                                     |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.community.v1.CommunityBoardService     |CreateChannel            |/tokuly.community.v1.CommunityBoardService/CreateChannel               |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.community.v1.CommunityBoardService     |UpdateChannel            |/tokuly.community.v1.CommunityBoardService/UpdateChannel               |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.community.v1.CommunityBoardService     |DeleteChannel            |/tokuly.community.v1.CommunityBoardService/DeleteChannel               |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.community.v1.CommunityBoardService     |ReorderChannels          |/tokuly.community.v1.CommunityBoardService/ReorderChannels             |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.community.v1.CommunityBoardService     |ListChannels             |/tokuly.community.v1.CommunityBoardService/ListChannels                |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.community.v1.CommunityBoardService     |CreateThread             |/tokuly.community.v1.CommunityBoardService/CreateThread                |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.community.v1.CommunityBoardService     |GetThread                |/tokuly.community.v1.CommunityBoardService/GetThread                   |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.community.v1.CommunityBoardService     |UpdateThread             |/tokuly.community.v1.CommunityBoardService/UpdateThread                |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.community.v1.CommunityBoardService     |DeleteThread             |/tokuly.community.v1.CommunityBoardService/DeleteThread                |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.community.v1.CommunityBoardService     |ListThreads              |/tokuly.community.v1.CommunityBoardService/ListThreads                 |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.community.v1.CommunityBoardService     |ListAnnouncements        |/tokuly.community.v1.CommunityBoardService/ListAnnouncements           |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.community.v1.CommunityBoardService     |ListFollowedThreads      |/tokuly.community.v1.CommunityBoardService/ListFollowedThreads         |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.community.v1.CommunityBoardService     |PinThread                |/tokuly.community.v1.CommunityBoardService/PinThread                   |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.community.v1.CommunityBoardService     |LockThread               |/tokuly.community.v1.CommunityBoardService/LockThread                  |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.community.v1.CommunityBoardService     |SetAnnouncement          |/tokuly.community.v1.CommunityBoardService/SetAnnouncement             |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.community.v1.CommunityBoardService     |SetThreadFollow          |/tokuly.community.v1.CommunityBoardService/SetThreadFollow             |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.community.v1.CommunityBoardService     |MarkRead                 |/tokuly.community.v1.CommunityBoardService/MarkRead                    |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.community.v1.CommunityBoardService     |VotePoll                 |/tokuly.community.v1.CommunityBoardService/VotePoll                    |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.community.v1.CommunityBoardService     |ClosePoll                |/tokuly.community.v1.CommunityBoardService/ClosePoll                   |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.community.v1.CommunityBoardService     |CreateReply              |/tokuly.community.v1.CommunityBoardService/CreateReply                 |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.community.v1.CommunityBoardService     |GetReply                 |/tokuly.community.v1.CommunityBoardService/GetReply                    |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.community.v1.CommunityBoardService     |UpdateReply              |/tokuly.community.v1.CommunityBoardService/UpdateReply                 |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.community.v1.CommunityBoardService     |DeleteReply              |/tokuly.community.v1.CommunityBoardService/DeleteReply                 |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.community.v1.CommunityBoardService     |ListReplies              |/tokuly.community.v1.CommunityBoardService/ListReplies                 |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.community.v1.CommunityDiscoveryService |ListDirectory            |/tokuly.community.v1.CommunityDiscoveryService/ListDirectory           |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.community.v1.CommunityDiscoveryService |ListTrending             |/tokuly.community.v1.CommunityDiscoveryService/ListTrending            |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.community.v1.CommunityDiscoveryService |ListFriendsCommunities   |/tokuly.community.v1.CommunityDiscoveryService/ListFriendsCommunities  |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.community.v1.CommunityDiscoveryService |ListSchoolCommunities    |/tokuly.community.v1.CommunityDiscoveryService/ListSchoolCommunities   |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.community.v1.CommunityDiscoveryService |ListPopularTags          |/tokuly.community.v1.CommunityDiscoveryService/ListPopularTags         |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.community.v1.CommunityEventService     |CreateEvent              |/tokuly.community.v1.CommunityEventService/CreateEvent                 |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.community.v1.CommunityEventService     |UpdateEvent              |/tokuly.community.v1.CommunityEventService/UpdateEvent                 |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.community.v1.CommunityEventService     |CancelEvent              |/tokuly.community.v1.CommunityEventService/CancelEvent                 |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.community.v1.CommunityEventService     |DeleteEvent              |/tokuly.community.v1.CommunityEventService/DeleteEvent                 |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.community.v1.CommunityEventService     |GetEvent                 |/tokuly.community.v1.CommunityEventService/GetEvent                    |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.community.v1.CommunityEventService     |ListEvents               |/tokuly.community.v1.CommunityEventService/ListEvents                  |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.community.v1.CommunityEventService     |ListMyEvents             |/tokuly.community.v1.CommunityEventService/ListMyEvents                |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.community.v1.CommunityEventService     |Rsvp                     |/tokuly.community.v1.CommunityEventService/Rsvp                        |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.community.v1.CommunityEventService     |ListAttendees            |/tokuly.community.v1.CommunityEventService/ListAttendees               |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.community.v1.CommunityEventService     |GetCheckInCode           |/tokuly.community.v1.CommunityEventService/GetCheckInCode              |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.community.v1.CommunityEventService     |CheckIn                  |/tokuly.community.v1.CommunityEventService/CheckIn                     |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.community.v1.CommunityEventService     |CheckInAttendee          |/tokuly.community.v1.CommunityEventService/CheckInAttendee             |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.community.v1.CommunityModerationService|RemoveMember             |/tokuly.community.v1.CommunityModerationService/RemoveMember           |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.community.v1.CommunityModerationService|BanMember                |/tokuly.community.v1.CommunityModerationService/BanMember              |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.community.v1.CommunityModerationService|UnbanMember              |/tokuly.community.v1.CommunityModerationService/UnbanMember            |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.community.v1.CommunityModerationService|ListBans                 |/tokuly.community.v1.CommunityModerationService/ListBans               |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.community.v1.CommunityModerationService|TimeoutMember            |/tokuly.community.v1.CommunityModerationService/TimeoutMember          |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.community.v1.CommunityModerationService|ClearTimeout             |/tokuly.community.v1.CommunityModerationService/ClearTimeout           |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.community.v1.CommunityModerationService|GetSafetySettings        |/tokuly.community.v1.CommunityModerationService/GetSafetySettings      |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.community.v1.CommunityModerationService|UpdateSafetySettings     |/tokuly.community.v1.CommunityModerationService/UpdateSafetySettings   |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.community.v1.CommunityModerationService|SetSlowMode              |/tokuly.community.v1.CommunityModerationService/SetSlowMode            |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.community.v1.CommunityModerationService|ListReviewQueue          |/tokuly.community.v1.CommunityModerationService/ListReviewQueue        |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.community.v1.CommunityModerationService|ReviewPost               |/tokuly.community.v1.CommunityModerationService/ReviewPost             |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.community.v1.CommunityModerationService|RevealAuthor             |/tokuly.community.v1.CommunityModerationService/RevealAuthor           |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.community.v1.CommunityModerationService|GetContentHistory        |/tokuly.community.v1.CommunityModerationService/GetContentHistory      |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.community.v1.CommunityModerationService|ListModerationLog        |/tokuly.community.v1.CommunityModerationService/ListModerationLog      |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.community.v1.CommunityService          |CreateCommunity          |/tokuly.community.v1.CommunityService/CreateCommunity                  |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.community.v1.CommunityService          |GetCommunity             |/tokuly.community.v1.CommunityService/GetCommunity                     |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.community.v1.CommunityService          |UpdateCommunity          |/tokuly.community.v1.CommunityService/UpdateCommunity                  |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.community.v1.CommunityService          |DeleteCommunity          |/tokuly.community.v1.CommunityService/DeleteCommunity                  |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.community.v1.CommunityService          |CheckHandle              |/tokuly.community.v1.CommunityService/CheckHandle                      |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.community.v1.CommunityService          |TransferOwnership        |/tokuly.community.v1.CommunityService/TransferOwnership                |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.community.v1.CommunityService          |ListMyCommunities        |/tokuly.community.v1.CommunityService/ListMyCommunities                |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.community.v1.CommunityService          |ListUserCommunities      |/tokuly.community.v1.CommunityService/ListUserCommunities              |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.community.v1.CommunityService          |JoinCommunity            |/tokuly.community.v1.CommunityService/JoinCommunity                    |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.community.v1.CommunityService          |PreviewInvite            |/tokuly.community.v1.CommunityService/PreviewInvite                    |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.community.v1.CommunityService          |LeaveCommunity           |/tokuly.community.v1.CommunityService/LeaveCommunity                   |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.community.v1.CommunityService          |CancelJoinRequest        |/tokuly.community.v1.CommunityService/CancelJoinRequest                |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.community.v1.CommunityService          |ListJoinRequests         |/tokuly.community.v1.CommunityService/ListJoinRequests                 |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.community.v1.CommunityService          |RespondJoinRequest       |/tokuly.community.v1.CommunityService/RespondJoinRequest               |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.community.v1.CommunityService          |ListMembers              |/tokuly.community.v1.CommunityService/ListMembers                      |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.community.v1.CommunityService          |GetMember                |/tokuly.community.v1.CommunityService/GetMember                        |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.community.v1.CommunityService          |SetMemberRole            |/tokuly.community.v1.CommunityService/SetMemberRole                    |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.community.v1.CommunityService          |UpdateMembership         |/tokuly.community.v1.CommunityService/UpdateMembership                 |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.community.v1.CommunityService          |CreateInvite             |/tokuly.community.v1.CommunityService/CreateInvite                     |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.community.v1.CommunityService          |ListInvites              |/tokuly.community.v1.CommunityService/ListInvites                      |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.community.v1.CommunityService          |RevokeInvite             |/tokuly.community.v1.CommunityService/RevokeInvite                     |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.dev.v1.AppService                      |CreateApp                |/tokuly.dev.v1.AppService/CreateApp                                    |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.dev.v1.AppService                      |UpdateApp                |/tokuly.dev.v1.AppService/UpdateApp                                    |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.dev.v1.AppService                      |GetApp                   |/tokuly.dev.v1.AppService/GetApp                                       |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.dev.v1.AppService                      |ListApps                 |/tokuly.dev.v1.AppService/ListApps                                     |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.dev.v1.AppService                      |DeleteApp                |/tokuly.dev.v1.AppService/DeleteApp                                    |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.dev.v1.AppService                      |RotateClientSecret       |/tokuly.dev.v1.AppService/RotateClientSecret                           |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.dev.v1.AppService                      |ListAppUsers             |/tokuly.dev.v1.AppService/ListAppUsers                                 |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.dev.v1.AuthorizationService            |GetPublicApp             |/tokuly.dev.v1.AuthorizationService/GetPublicApp                       |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.dev.v1.AuthorizationService            |GetConsent               |/tokuly.dev.v1.AuthorizationService/GetConsent                         |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.dev.v1.AuthorizationService            |ApproveAuthorization     |/tokuly.dev.v1.AuthorizationService/ApproveAuthorization               |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.dev.v1.AuthorizationService            |DenyAuthorization        |/tokuly.dev.v1.AuthorizationService/DenyAuthorization                  |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.dev.v1.AuthorizationService            |GetDeviceConsent         |/tokuly.dev.v1.AuthorizationService/GetDeviceConsent                   |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.dev.v1.AuthorizationService            |ApproveDevice            |/tokuly.dev.v1.AuthorizationService/ApproveDevice                      |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.dev.v1.AuthorizationService            |DenyDevice               |/tokuly.dev.v1.AuthorizationService/DenyDevice                         |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.dev.v1.AuthorizationService            |ListAuthorizedApps       |/tokuly.dev.v1.AuthorizationService/ListAuthorizedApps                 |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.dev.v1.AuthorizationService            |RevokeAuthorizedApp      |/tokuly.dev.v1.AuthorizationService/RevokeAuthorizedApp                |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.dev.v1.BotService                      |CreateBot                |/tokuly.dev.v1.BotService/CreateBot                                    |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.dev.v1.BotService                      |GetBot                   |/tokuly.dev.v1.BotService/GetBot                                       |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.dev.v1.BotService                      |ListBots                 |/tokuly.dev.v1.BotService/ListBots                                     |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.dev.v1.BotService                      |UpdateBot                |/tokuly.dev.v1.BotService/UpdateBot                                    |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.dev.v1.BotService                      |SetBotDisabled           |/tokuly.dev.v1.BotService/SetBotDisabled                               |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.dev.v1.BotService                      |DeleteBot                |/tokuly.dev.v1.BotService/DeleteBot                                    |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.dev.v1.BotService                      |CreateBotToken           |/tokuly.dev.v1.BotService/CreateBotToken                               |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.dev.v1.BotService                      |ListBotTokens            |/tokuly.dev.v1.BotService/ListBotTokens                                |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.dev.v1.BotService                      |RevokeBotToken           |/tokuly.dev.v1.BotService/RevokeBotToken                               |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.dev.v1.BotService                      |OfferBotTransfer         |/tokuly.dev.v1.BotService/OfferBotTransfer                             |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.dev.v1.BotService                      |ListBotTransfers         |/tokuly.dev.v1.BotService/ListBotTransfers                             |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.dev.v1.BotService                      |AcceptBotTransfer        |/tokuly.dev.v1.BotService/AcceptBotTransfer                            |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.dev.v1.BotService                      |CancelBotTransfer        |/tokuly.dev.v1.BotService/CancelBotTransfer                            |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.dev.v1.MiniAppReviewService            |ListMiniAppReviews       |/tokuly.dev.v1.MiniAppReviewService/ListMiniAppReviews                 |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.dev.v1.MiniAppReviewService            |ReviewMiniApp            |/tokuly.dev.v1.MiniAppReviewService/ReviewMiniApp                      |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.dev.v1.MiniAppService                  |ListMiniAppScopes        |/tokuly.dev.v1.MiniAppService/ListMiniAppScopes                        |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.dev.v1.MiniAppService                  |GetMiniAppReview         |/tokuly.dev.v1.MiniAppService/GetMiniAppReview                         |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.dev.v1.MiniAppService                  |SetMiniAppManifest       |/tokuly.dev.v1.MiniAppService/SetMiniAppManifest                       |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.dev.v1.MiniAppService                  |SubmitMiniApp            |/tokuly.dev.v1.MiniAppService/SubmitMiniApp                            |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.dev.v1.MiniAppService                  |DeleteMiniApp            |/tokuly.dev.v1.MiniAppService/DeleteMiniApp                            |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.dev.v1.MiniAppService                  |GetMiniApp               |/tokuly.dev.v1.MiniAppService/GetMiniApp                               |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.dev.v1.MiniAppService                  |ListMiniApps             |/tokuly.dev.v1.MiniAppService/ListMiniApps                             |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.dev.v1.MiniAppService                  |GrantMiniApp             |/tokuly.dev.v1.MiniAppService/GrantMiniApp                             |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.dev.v1.MiniAppService                  |RevokeMiniAppGrant       |/tokuly.dev.v1.MiniAppService/RevokeMiniAppGrant                       |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.dev.v1.MiniAppService                  |GetMiniAppPeople         |/tokuly.dev.v1.MiniAppService/GetMiniAppPeople                         |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.dev.v1.MiniAppService                  |CheckMiniAppFriends      |/tokuly.dev.v1.MiniAppService/CheckMiniAppFriends                      |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.dev.v1.MiniAppService                  |StartMiniAppSignIn       |/tokuly.dev.v1.MiniAppService/StartMiniAppSignIn                       |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.dev.v1.ReferenceService                |ListServices             |/tokuly.dev.v1.ReferenceService/ListServices                           |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.dev.v1.ReferenceService                |GetMethod                |/tokuly.dev.v1.ReferenceService/GetMethod                              |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.dev.v1.TokenService                    |ListScopes               |/tokuly.dev.v1.TokenService/ListScopes                                 |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.dev.v1.TokenService                    |CreateToken              |/tokuly.dev.v1.TokenService/CreateToken                                |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.dev.v1.TokenService                    |ListTokens               |/tokuly.dev.v1.TokenService/ListTokens                                 |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.dev.v1.TokenService                    |RevokeToken              |/tokuly.dev.v1.TokenService/RevokeToken                                |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.dev.v1.TokenService                    |GetCurrentToken          |/tokuly.dev.v1.TokenService/GetCurrentToken                            |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.dev.v1.UsageService                    |GetUsage                 |/tokuly.dev.v1.UsageService/GetUsage                                   |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.dev.v1.WebhookService                  |ListEventTypes           |/tokuly.dev.v1.WebhookService/ListEventTypes                           |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.dev.v1.WebhookService                  |CreateWebhook            |/tokuly.dev.v1.WebhookService/CreateWebhook                            |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.dev.v1.WebhookService                  |UpdateWebhook            |/tokuly.dev.v1.WebhookService/UpdateWebhook                            |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.dev.v1.WebhookService                  |GetWebhook               |/tokuly.dev.v1.WebhookService/GetWebhook                               |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.dev.v1.WebhookService                  |ListWebhooks             |/tokuly.dev.v1.WebhookService/ListWebhooks                             |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.dev.v1.WebhookService                  |DeleteWebhook            |/tokuly.dev.v1.WebhookService/DeleteWebhook                            |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.dev.v1.WebhookService                  |RotateWebhookSecret      |/tokuly.dev.v1.WebhookService/RotateWebhookSecret                      |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.dev.v1.WebhookService                  |PingWebhook              |/tokuly.dev.v1.WebhookService/PingWebhook                              |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.dev.v1.WebhookService                  |ListDeliveries           |/tokuly.dev.v1.WebhookService/ListDeliveries                           |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.dev.v1.WebhookService                  |GetDelivery              |/tokuly.dev.v1.WebhookService/GetDelivery                              |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.dev.v1.WebhookService                  |ReplayDelivery           |/tokuly.dev.v1.WebhookService/ReplayDelivery                           |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.emoji.v1.EmojiAdminService             |ListReviewQueue          |/tokuly.emoji.v1.EmojiAdminService/ListReviewQueue                     |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.emoji.v1.EmojiAdminService             |ApproveEmoji             |/tokuly.emoji.v1.EmojiAdminService/ApproveEmoji                        |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.emoji.v1.EmojiAdminService             |RejectEmoji              |/tokuly.emoji.v1.EmojiAdminService/RejectEmoji                         |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.emoji.v1.EmojiAdminService             |ListEmoji                |/tokuly.emoji.v1.EmojiAdminService/ListEmoji                           |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.emoji.v1.EmojiAdminService             |AddEmoji                 |/tokuly.emoji.v1.EmojiAdminService/AddEmoji                            |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.emoji.v1.EmojiAdminService             |UpdateEmoji              |/tokuly.emoji.v1.EmojiAdminService/UpdateEmoji                         |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.emoji.v1.EmojiAdminService             |DisableEmoji             |/tokuly.emoji.v1.EmojiAdminService/DisableEmoji                        |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.emoji.v1.EmojiAdminService             |EnableEmoji              |/tokuly.emoji.v1.EmojiAdminService/EnableEmoji                         |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.emoji.v1.EmojiAdminService             |DeleteEmoji              |/tokuly.emoji.v1.EmojiAdminService/DeleteEmoji                         |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.emoji.v1.EmojiAdminService             |BulkUpdateEmoji          |/tokuly.emoji.v1.EmojiAdminService/BulkUpdateEmoji                     |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.emoji.v1.EmojiAdminService             |BulkDeleteEmoji          |/tokuly.emoji.v1.EmojiAdminService/BulkDeleteEmoji                     |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.emoji.v1.EmojiAdminService             |SetSubmitterTrusted      |/tokuly.emoji.v1.EmojiAdminService/SetSubmitterTrusted                 |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.emoji.v1.EmojiAdminService             |ListTrustedSubmitters    |/tokuly.emoji.v1.EmojiAdminService/ListTrustedSubmitters               |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.emoji.v1.EmojiAdminService             |CreateCategory           |/tokuly.emoji.v1.EmojiAdminService/CreateCategory                      |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.emoji.v1.EmojiAdminService             |RenameCategory           |/tokuly.emoji.v1.EmojiAdminService/RenameCategory                      |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.emoji.v1.EmojiAdminService             |ReorderCategories        |/tokuly.emoji.v1.EmojiAdminService/ReorderCategories                   |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.emoji.v1.EmojiAdminService             |DeleteCategory           |/tokuly.emoji.v1.EmojiAdminService/DeleteCategory                      |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.emoji.v1.EmojiAdminService             |StartImport              |/tokuly.emoji.v1.EmojiAdminService/StartImport                         |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.emoji.v1.EmojiAdminService             |GetImport                |/tokuly.emoji.v1.EmojiAdminService/GetImport                           |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.emoji.v1.EmojiAdminService             |ListImports              |/tokuly.emoji.v1.EmojiAdminService/ListImports                         |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.emoji.v1.EmojiAdminService             |StartExport              |/tokuly.emoji.v1.EmojiAdminService/StartExport                         |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.emoji.v1.EmojiAdminService             |GetExport                |/tokuly.emoji.v1.EmojiAdminService/GetExport                           |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.emoji.v1.EmojiAdminService             |ListExports              |/tokuly.emoji.v1.EmojiAdminService/ListExports                         |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.emoji.v1.EmojiService                  |GetCatalog               |/tokuly.emoji.v1.EmojiService/GetCatalog                               |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.emoji.v1.EmojiService                  |GetCatalogChanges        |/tokuly.emoji.v1.EmojiService/GetCatalogChanges                        |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.emoji.v1.EmojiService                  |SearchEmoji              |/tokuly.emoji.v1.EmojiService/SearchEmoji                              |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.emoji.v1.EmojiService                  |ListPopularEmoji         |/tokuly.emoji.v1.EmojiService/ListPopularEmoji                         |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.emoji.v1.EmojiService                  |ListNewestEmoji          |/tokuly.emoji.v1.EmojiService/ListNewestEmoji                          |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.emoji.v1.EmojiService                  |GetEmoji                 |/tokuly.emoji.v1.EmojiService/GetEmoji                                 |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.emoji.v1.EmojiService                  |ListCategories           |/tokuly.emoji.v1.EmojiService/ListCategories                           |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.emoji.v1.EmojiService                  |ListAuthorEmoji          |/tokuly.emoji.v1.EmojiService/ListAuthorEmoji                          |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.emoji.v1.EmojiService                  |GetDeck                  |/tokuly.emoji.v1.EmojiService/GetDeck                                  |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.emoji.v1.EmojiService                  |SetDeck                  |/tokuly.emoji.v1.EmojiService/SetDeck                                  |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.emoji.v1.EmojiService                  |ResetDeck                |/tokuly.emoji.v1.EmojiService/ResetDeck                                |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.emoji.v1.EmojiService                  |RecordUse                |/tokuly.emoji.v1.EmojiService/RecordUse                                |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.emoji.v1.EmojiService                  |ListRecentEmoji          |/tokuly.emoji.v1.EmojiService/ListRecentEmoji                          |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.emoji.v1.EmojiService                  |ClearRecentEmoji         |/tokuly.emoji.v1.EmojiService/ClearRecentEmoji                         |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.emoji.v1.EmojiSubmissionService        |GetSubmitterProfile      |/tokuly.emoji.v1.EmojiSubmissionService/GetSubmitterProfile            |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.emoji.v1.EmojiSubmissionService        |CheckName                |/tokuly.emoji.v1.EmojiSubmissionService/CheckName                      |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.emoji.v1.EmojiSubmissionService        |SubmitEmoji              |/tokuly.emoji.v1.EmojiSubmissionService/SubmitEmoji                    |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.emoji.v1.EmojiSubmissionService        |UpdateSubmission         |/tokuly.emoji.v1.EmojiSubmissionService/UpdateSubmission               |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.emoji.v1.EmojiSubmissionService        |WithdrawSubmission       |/tokuly.emoji.v1.EmojiSubmissionService/WithdrawSubmission             |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.emoji.v1.EmojiSubmissionService        |ListMySubmissions        |/tokuly.emoji.v1.EmojiSubmissionService/ListMySubmissions              |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.engagement.v1.BookmarkService          |AddBookmark              |/tokuly.engagement.v1.BookmarkService/AddBookmark                      |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.engagement.v1.BookmarkService          |RemoveBookmark           |/tokuly.engagement.v1.BookmarkService/RemoveBookmark                   |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.engagement.v1.BookmarkService          |ListBookmarks            |/tokuly.engagement.v1.BookmarkService/ListBookmarks                    |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.engagement.v1.BookmarkService          |ListCollections          |/tokuly.engagement.v1.BookmarkService/ListCollections                  |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.engagement.v1.BookmarkService          |CreateCollection         |/tokuly.engagement.v1.BookmarkService/CreateCollection                 |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.engagement.v1.BookmarkService          |UpdateCollection         |/tokuly.engagement.v1.BookmarkService/UpdateCollection                 |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.engagement.v1.BookmarkService          |DeleteCollection         |/tokuly.engagement.v1.BookmarkService/DeleteCollection                 |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.engagement.v1.CommentModerationService |ListReceivedComments     |/tokuly.engagement.v1.CommentModerationService/ListReceivedComments    |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.engagement.v1.CommentModerationService |ApproveComment           |/tokuly.engagement.v1.CommentModerationService/ApproveComment          |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.engagement.v1.CommentModerationService |HideComment              |/tokuly.engagement.v1.CommentModerationService/HideComment             |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.engagement.v1.CommentModerationService |GetModerationSettings    |/tokuly.engagement.v1.CommentModerationService/GetModerationSettings   |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.engagement.v1.CommentModerationService |UpdateModerationSettings |/tokuly.engagement.v1.CommentModerationService/UpdateModerationSettings|unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.engagement.v1.CommentModerationService |BlockCommenter           |/tokuly.engagement.v1.CommentModerationService/BlockCommenter          |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.engagement.v1.CommentModerationService |UnblockCommenter         |/tokuly.engagement.v1.CommentModerationService/UnblockCommenter        |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.engagement.v1.CommentModerationService |ListBlockedCommenters    |/tokuly.engagement.v1.CommentModerationService/ListBlockedCommenters   |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.engagement.v1.CommentService           |ListComments             |/tokuly.engagement.v1.CommentService/ListComments                      |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.engagement.v1.CommentService           |ListReplies              |/tokuly.engagement.v1.CommentService/ListReplies                       |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.engagement.v1.CommentService           |GetComment               |/tokuly.engagement.v1.CommentService/GetComment                        |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.engagement.v1.CommentService           |CreateComment            |/tokuly.engagement.v1.CommentService/CreateComment                     |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.engagement.v1.CommentService           |UpdateComment            |/tokuly.engagement.v1.CommentService/UpdateComment                     |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.engagement.v1.CommentService           |DeleteComment            |/tokuly.engagement.v1.CommentService/DeleteComment                     |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.engagement.v1.CommentService           |PinComment               |/tokuly.engagement.v1.CommentService/PinComment                        |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.engagement.v1.CommentService           |UnpinComment             |/tokuly.engagement.v1.CommentService/UnpinComment                      |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.engagement.v1.CommentService           |SetCommentHeart          |/tokuly.engagement.v1.CommentService/SetCommentHeart                   |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.engagement.v1.CommentService           |ListMyComments           |/tokuly.engagement.v1.CommentService/ListMyComments                    |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.engagement.v1.EngagementService        |GetEngagement            |/tokuly.engagement.v1.EngagementService/GetEngagement                  |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.engagement.v1.EngagementService        |BatchGetEngagement       |/tokuly.engagement.v1.EngagementService/BatchGetEngagement             |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.engagement.v1.EngagementService        |RecordShare              |/tokuly.engagement.v1.EngagementService/RecordShare                    |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.engagement.v1.EngagementService        |GetShareStats            |/tokuly.engagement.v1.EngagementService/GetShareStats                  |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.engagement.v1.ReactionService          |SetReaction              |/tokuly.engagement.v1.ReactionService/SetReaction                      |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.engagement.v1.ReactionService          |RemoveReaction           |/tokuly.engagement.v1.ReactionService/RemoveReaction                   |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.engagement.v1.ReactionService          |ListReactions            |/tokuly.engagement.v1.ReactionService/ListReactions                    |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.engagement.v1.ReactionService          |ListMyReactions          |/tokuly.engagement.v1.ReactionService/ListMyReactions                  |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.engagement.v1.ReactionService          |GetReactionSettings      |/tokuly.engagement.v1.ReactionService/GetReactionSettings              |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.engagement.v1.ReactionService          |UpdateReactionSettings   |/tokuly.engagement.v1.ReactionService/UpdateReactionSettings           |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.engagement.v1.ReportService            |CreateReport             |/tokuly.engagement.v1.ReportService/CreateReport                       |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.engagement.v1.ReportService            |ListMyReports            |/tokuly.engagement.v1.ReportService/ListMyReports                      |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.federation.v1.FederationAdminService   |ListInstances            |/tokuly.federation.v1.FederationAdminService/ListInstances             |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.federation.v1.FederationAdminService   |SetInstancePolicy        |/tokuly.federation.v1.FederationAdminService/SetInstancePolicy         |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.federation.v1.FederationAdminService   |ListInstanceActions      |/tokuly.federation.v1.FederationAdminService/ListInstanceActions       |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.federation.v1.FederationService        |GetFederationSettings    |/tokuly.federation.v1.FederationService/GetFederationSettings          |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.federation.v1.FederationService        |UpdateFederationSettings |/tokuly.federation.v1.FederationService/UpdateFederationSettings       |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.federation.v1.FederationService        |RotateFederationKey      |/tokuly.federation.v1.FederationService/RotateFederationKey            |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.federation.v1.FederationService        |ListRemoteFollowers      |/tokuly.federation.v1.FederationService/ListRemoteFollowers            |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.federation.v1.FederationService        |RemoveRemoteFollower     |/tokuly.federation.v1.FederationService/RemoveRemoteFollower           |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.federation.v1.FederationService        |LookUpRemoteAccount      |/tokuly.federation.v1.FederationService/LookUpRemoteAccount            |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.federation.v1.FederationService        |FollowRemoteAccount      |/tokuly.federation.v1.FederationService/FollowRemoteAccount            |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.federation.v1.FederationService        |UnfollowRemoteAccount    |/tokuly.federation.v1.FederationService/UnfollowRemoteAccount          |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.federation.v1.FederationService        |ListRemoteFollowing      |/tokuly.federation.v1.FederationService/ListRemoteFollowing            |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.federation.v1.FederationService        |BlockRemoteAccount       |/tokuly.federation.v1.FederationService/BlockRemoteAccount             |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.federation.v1.FederationService        |UnblockRemoteAccount     |/tokuly.federation.v1.FederationService/UnblockRemoteAccount           |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.federation.v1.FederationService        |HideRemoteServer         |/tokuly.federation.v1.FederationService/HideRemoteServer               |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.federation.v1.FederationService        |UnhideRemoteServer       |/tokuly.federation.v1.FederationService/UnhideRemoteServer             |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.federation.v1.FederationService        |ListHiddenRemoteServers  |/tokuly.federation.v1.FederationService/ListHiddenRemoteServers        |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.feed.v1.ActivityService                |ListMyActivity           |/tokuly.feed.v1.ActivityService/ListMyActivity                         |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.feed.v1.ActivityService                |DeleteActivity           |/tokuly.feed.v1.ActivityService/DeleteActivity                         |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.feed.v1.ActivityService                |ClearActivity            |/tokuly.feed.v1.ActivityService/ClearActivity                          |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.feed.v1.ActivityService                |ListUserActivity         |/tokuly.feed.v1.ActivityService/ListUserActivity                       |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.feed.v1.ActivityService                |ListFriendsActivity      |/tokuly.feed.v1.ActivityService/ListFriendsActivity                    |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.feed.v1.ActivityService                |GetActivityPreferences   |/tokuly.feed.v1.ActivityService/GetActivityPreferences                 |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.feed.v1.ActivityService                |SetActivityKindVisibility|/tokuly.feed.v1.ActivityService/SetActivityKindVisibility              |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.feed.v1.HomeFeedService                |ListHomeFeed             |/tokuly.feed.v1.HomeFeedService/ListHomeFeed                           |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.feed.v1.MapStoryService                |ListMapStories           |/tokuly.feed.v1.MapStoryService/ListMapStories                         |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.feed.v1.MapStoryService                |GetMapStoryTray          |/tokuly.feed.v1.MapStoryService/GetMapStoryTray                        |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.feed.v1.MapStoryService                |MarkMapStorySeen         |/tokuly.feed.v1.MapStoryService/MarkMapStorySeen                       |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.feed.v1.NewsAdminService               |ListManagedNewsSources   |/tokuly.feed.v1.NewsAdminService/ListManagedNewsSources                |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.feed.v1.NewsAdminService               |CreateNewsSource         |/tokuly.feed.v1.NewsAdminService/CreateNewsSource                      |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.feed.v1.NewsAdminService               |UpdateNewsSource         |/tokuly.feed.v1.NewsAdminService/UpdateNewsSource                      |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.feed.v1.NewsAdminService               |DeleteNewsSource         |/tokuly.feed.v1.NewsAdminService/DeleteNewsSource                      |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.feed.v1.NewsAdminService               |RefreshNewsSources       |/tokuly.feed.v1.NewsAdminService/RefreshNewsSources                    |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.feed.v1.NewsAdminService               |RemoveNewsArticle        |/tokuly.feed.v1.NewsAdminService/RemoveNewsArticle                     |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.feed.v1.NewsService                    |ListNews                 |/tokuly.feed.v1.NewsService/ListNews                                   |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.feed.v1.NewsService                    |GetNewsArticle           |/tokuly.feed.v1.NewsService/GetNewsArticle                             |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.feed.v1.NewsService                    |RecordNewsClick          |/tokuly.feed.v1.NewsService/RecordNewsClick                            |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.feed.v1.NewsService                    |SendNewsFeedback         |/tokuly.feed.v1.NewsService/SendNewsFeedback                           |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.feed.v1.NewsService                    |ListNewsTags             |/tokuly.feed.v1.NewsService/ListNewsTags                               |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.feed.v1.NewsService                    |ResetNewsInterests       |/tokuly.feed.v1.NewsService/ResetNewsInterests                         |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.feed.v1.NewsService                    |ListNewsSources          |/tokuly.feed.v1.NewsService/ListNewsSources                            |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.feed.v1.NewsService                    |GetNewsTrainingConsent   |/tokuly.feed.v1.NewsService/GetNewsTrainingConsent                     |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.feed.v1.NewsService                    |SetNewsTrainingConsent   |/tokuly.feed.v1.NewsService/SetNewsTrainingConsent                     |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.feed.v1.RecapService                   |GetRecap                 |/tokuly.feed.v1.RecapService/GetRecap                                  |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.geo.v1.FootprintService                |GetCells                 |/tokuly.geo.v1.FootprintService/GetCells                               |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.geo.v1.FootprintService                |GetStats                 |/tokuly.geo.v1.FootprintService/GetStats                               |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.geo.v1.FootprintService                |GetLeaderboard           |/tokuly.geo.v1.FootprintService/GetLeaderboard                         |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.geo.v1.FootprintService                |GetRecap                 |/tokuly.geo.v1.FootprintService/GetRecap                               |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.geo.v1.HistoryService                  |ListVisits               |/tokuly.geo.v1.HistoryService/ListVisits                               |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.geo.v1.HistoryService                  |ListActiveDays           |/tokuly.geo.v1.HistoryService/ListActiveDays                           |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.geo.v1.HistoryService                  |GetDay                   |/tokuly.geo.v1.HistoryService/GetDay                                   |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.geo.v1.HistoryService                  |GetRoute                 |/tokuly.geo.v1.HistoryService/GetRoute                                 |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.geo.v1.HistoryService                  |SetDayMemo               |/tokuly.geo.v1.HistoryService/SetDayMemo                               |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.geo.v1.HistoryService                  |ListNights               |/tokuly.geo.v1.HistoryService/ListNights                               |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.geo.v1.HistoryService                  |GetStats                 |/tokuly.geo.v1.HistoryService/GetStats                                 |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.geo.v1.HistoryService                  |DeleteHistory            |/tokuly.geo.v1.HistoryService/DeleteHistory                            |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.geo.v1.ImportService                   |StartImport              |/tokuly.geo.v1.ImportService/StartImport                               |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.geo.v1.ImportService                   |GetImport                |/tokuly.geo.v1.ImportService/GetImport                                 |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.geo.v1.ImportService                   |ListImports              |/tokuly.geo.v1.ImportService/ListImports                               |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.geo.v1.ImportService                   |SetImportShared          |/tokuly.geo.v1.ImportService/SetImportShared                           |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.geo.v1.ImportService                   |CancelImport             |/tokuly.geo.v1.ImportService/CancelImport                              |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.geo.v1.ImportService                   |UndoImport               |/tokuly.geo.v1.ImportService/UndoImport                                |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.geo.v1.LocationService                 |ReportLocations          |/tokuly.geo.v1.LocationService/ReportLocations                         |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.geo.v1.LocationService                 |StopSharing              |/tokuly.geo.v1.LocationService/StopSharing                             |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.geo.v1.LocationService                 |ListFriendLocations      |/tokuly.geo.v1.LocationService/ListFriendLocations                     |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.geo.v1.LocationService                 |WatchFriendLocations     |/tokuly.geo.v1.LocationService/WatchFriendLocations                    |server_streaming".
          05 FILLER PIC X(161) VALUE "tokuly.geo.v1.LocationService                 |GetMyLocation            |/tokuly.geo.v1.LocationService/GetMyLocation                           |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.geo.v1.LocationService                 |GetGhostSettings         |/tokuly.geo.v1.LocationService/GetGhostSettings                        |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.geo.v1.LocationService                 |SetGhostMode             |/tokuly.geo.v1.LocationService/SetGhostMode                            |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.geo.v1.LocationService                 |ListGatherings           |/tokuly.geo.v1.LocationService/ListGatherings                          |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.geo.v1.LocationService                 |CreateLiveShare          |/tokuly.geo.v1.LocationService/CreateLiveShare                         |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.geo.v1.LocationService                 |ListLiveShares           |/tokuly.geo.v1.LocationService/ListLiveShares                          |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.geo.v1.LocationService                 |RevokeLiveShare          |/tokuly.geo.v1.LocationService/RevokeLiveShare                         |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.geo.v1.LocationService                 |GetLiveShare             |/tokuly.geo.v1.LocationService/GetLiveShare                            |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.geo.v1.LocationService                 |WatchLiveShare           |/tokuly.geo.v1.LocationService/WatchLiveShare                          |server_streaming".
          05 FILLER PIC X(161) VALUE "tokuly.geo.v1.PlaceService                    |ListMyPlaces             |/tokuly.geo.v1.PlaceService/ListMyPlaces                               |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.geo.v1.PlaceService                    |CreatePlace              |/tokuly.geo.v1.PlaceService/CreatePlace                                |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.geo.v1.PlaceService                    |UpdatePlace              |/tokuly.geo.v1.PlaceService/UpdatePlace                                |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.geo.v1.PlaceService                    |DeletePlace              |/tokuly.geo.v1.PlaceService/DeletePlace                                |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.geo.v1.PlaceService                    |GetPlace                 |/tokuly.geo.v1.PlaceService/GetPlace                                   |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.geo.v1.PlaceService                    |SearchPlaces             |/tokuly.geo.v1.PlaceService/SearchPlaces                               |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.geo.v1.PlaceService                    |ListPlaceSuggestions     |/tokuly.geo.v1.PlaceService/ListPlaceSuggestions                       |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.geo.v1.PlaceService                    |DismissPlaceSuggestion   |/tokuly.geo.v1.PlaceService/DismissPlaceSuggestion                     |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.geo.v1.PlaceService                    |SavePlace                |/tokuly.geo.v1.PlaceService/SavePlace                                  |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.geo.v1.PlaceService                    |UnsavePlace              |/tokuly.geo.v1.PlaceService/UnsavePlace                                |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.geo.v1.PlaceService                    |ListSavedPlaces          |/tokuly.geo.v1.PlaceService/ListSavedPlaces                            |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.geo.v1.PlaceService                    |ReverseGeocode           |/tokuly.geo.v1.PlaceService/ReverseGeocode                             |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.geo.v1.PlaceService                    |CheckIn                  |/tokuly.geo.v1.PlaceService/CheckIn                                    |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.geo.v1.SafetyService                   |CreatePlaceAlert         |/tokuly.geo.v1.SafetyService/CreatePlaceAlert                          |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.geo.v1.SafetyService                   |RespondPlaceAlert        |/tokuly.geo.v1.SafetyService/RespondPlaceAlert                         |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.geo.v1.SafetyService                   |ListPlaceAlerts          |/tokuly.geo.v1.SafetyService/ListPlaceAlerts                           |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.geo.v1.SafetyService                   |DeletePlaceAlert         |/tokuly.geo.v1.SafetyService/DeletePlaceAlert                          |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.geo.v1.SafetyService                   |TriggerSos               |/tokuly.geo.v1.SafetyService/TriggerSos                                |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.geo.v1.SafetyService                   |ResolveSos               |/tokuly.geo.v1.SafetyService/ResolveSos                                |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.geo.v1.SafetyService                   |GetActiveSos             |/tokuly.geo.v1.SafetyService/GetActiveSos                              |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.geo.v1.TripService                     |StartTrip                |/tokuly.geo.v1.TripService/StartTrip                                   |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.geo.v1.TripService                     |EndTrip                  |/tokuly.geo.v1.TripService/EndTrip                                     |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.geo.v1.TripService                     |GetTrip                  |/tokuly.geo.v1.TripService/GetTrip                                     |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.geo.v1.TripService                     |ListActiveTrips          |/tokuly.geo.v1.TripService/ListActiveTrips                             |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.geo.v1.TripService                     |GetDirections            |/tokuly.geo.v1.TripService/GetDirections                               |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.identity.v1.AccountService             |GetMe                    |/tokuly.identity.v1.AccountService/GetMe                               |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.identity.v1.AccountService             |UpdateProfile            |/tokuly.identity.v1.AccountService/UpdateProfile                       |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.identity.v1.AccountService             |SetStatus                |/tokuly.identity.v1.AccountService/SetStatus                           |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.identity.v1.AccountService             |GetSettings              |/tokuly.identity.v1.AccountService/GetSettings                         |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.identity.v1.AccountService             |UpdateSettings           |/tokuly.identity.v1.AccountService/UpdateSettings                      |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.identity.v1.AccountService             |SetBirthdate             |/tokuly.identity.v1.AccountService/SetBirthdate                        |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.identity.v1.AccountService             |ChangePassword           |/tokuly.identity.v1.AccountService/ChangePassword                      |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.identity.v1.AccountService             |ChangeEmail              |/tokuly.identity.v1.AccountService/ChangeEmail                         |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.identity.v1.AccountService             |ListSessions             |/tokuly.identity.v1.AccountService/ListSessions                        |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.identity.v1.AccountService             |RevokeSession            |/tokuly.identity.v1.AccountService/RevokeSession                       |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.identity.v1.AccountService             |ListPasskeys             |/tokuly.identity.v1.AccountService/ListPasskeys                        |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.identity.v1.AccountService             |DeletePasskey            |/tokuly.identity.v1.AccountService/DeletePasskey                       |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.identity.v1.AccountService             |BeginTotpSetup           |/tokuly.identity.v1.AccountService/BeginTotpSetup                      |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.identity.v1.AccountService             |EnableTotp               |/tokuly.identity.v1.AccountService/EnableTotp                          |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.identity.v1.AccountService             |DisableTotp              |/tokuly.identity.v1.AccountService/DisableTotp                         |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.identity.v1.AccountService             |ListSecurityEvents       |/tokuly.identity.v1.AccountService/ListSecurityEvents                  |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.identity.v1.AccountService             |RequestAccountDeletion   |/tokuly.identity.v1.AccountService/RequestAccountDeletion              |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.identity.v1.AccountService             |CancelAccountDeletion    |/tokuly.identity.v1.AccountService/CancelAccountDeletion               |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.identity.v1.AccountService             |RequestDataExport        |/tokuly.identity.v1.AccountService/RequestDataExport                   |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.identity.v1.AccountService             |ListDataExports          |/tokuly.identity.v1.AccountService/ListDataExports                     |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.identity.v1.AccountService             |ListConnections          |/tokuly.identity.v1.AccountService/ListConnections                     |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.identity.v1.AccountService             |BeginConnection          |/tokuly.identity.v1.AccountService/BeginConnection                     |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.identity.v1.AccountService             |FinishConnection         |/tokuly.identity.v1.AccountService/FinishConnection                    |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.identity.v1.AccountService             |DeleteConnection         |/tokuly.identity.v1.AccountService/DeleteConnection                    |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.identity.v1.AccountService             |UpdateProfileExtras      |/tokuly.identity.v1.AccountService/UpdateProfileExtras                 |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.identity.v1.AccountService             |PinSong                  |/tokuly.identity.v1.AccountService/PinSong                             |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.identity.v1.AccountService             |RecheckProfileLinks      |/tokuly.identity.v1.AccountService/RecheckProfileLinks                 |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.identity.v1.AuthService                |SignUp                   |/tokuly.identity.v1.AuthService/SignUp                                 |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.identity.v1.AuthService                |SignIn                   |/tokuly.identity.v1.AuthService/SignIn                                 |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.identity.v1.AuthService                |RefreshToken             |/tokuly.identity.v1.AuthService/RefreshToken                           |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.identity.v1.AuthService                |SignOut                  |/tokuly.identity.v1.AuthService/SignOut                                |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.identity.v1.AuthService                |CheckHandle              |/tokuly.identity.v1.AuthService/CheckHandle                            |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.identity.v1.AuthService                |GetAuthCapabilities      |/tokuly.identity.v1.AuthService/GetAuthCapabilities                    |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.identity.v1.AuthService                |BeginPasskeyRegistration |/tokuly.identity.v1.AuthService/BeginPasskeyRegistration               |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.identity.v1.AuthService                |FinishPasskeyRegistration|/tokuly.identity.v1.AuthService/FinishPasskeyRegistration              |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.identity.v1.AuthService                |BeginPasskeySignIn       |/tokuly.identity.v1.AuthService/BeginPasskeySignIn                     |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.identity.v1.AuthService                |FinishPasskeySignIn      |/tokuly.identity.v1.AuthService/FinishPasskeySignIn                    |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.identity.v1.AuthService                |RequestEmailVerification |/tokuly.identity.v1.AuthService/RequestEmailVerification               |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.identity.v1.AuthService                |VerifyEmail              |/tokuly.identity.v1.AuthService/VerifyEmail                            |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.identity.v1.AuthService                |RequestPasswordReset     |/tokuly.identity.v1.AuthService/RequestPasswordReset                   |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.identity.v1.AuthService                |ResetPassword            |/tokuly.identity.v1.AuthService/ResetPassword                          |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.identity.v1.AuthService                |StartDeviceLogin         |/tokuly.identity.v1.AuthService/StartDeviceLogin                       |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.identity.v1.AuthService                |PollDeviceLogin          |/tokuly.identity.v1.AuthService/PollDeviceLogin                        |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.identity.v1.AuthService                |GetDeviceLogin           |/tokuly.identity.v1.AuthService/GetDeviceLogin                         |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.identity.v1.AuthService                |ApproveDeviceLogin       |/tokuly.identity.v1.AuthService/ApproveDeviceLogin                     |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.identity.v1.AuthService                |ListDeviceAccounts       |/tokuly.identity.v1.AuthService/ListDeviceAccounts                     |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.identity.v1.AuthService                |SwitchAccount            |/tokuly.identity.v1.AuthService/SwitchAccount                          |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.identity.v1.AuthService                |RemoveDeviceAccount      |/tokuly.identity.v1.AuthService/RemoveDeviceAccount                    |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.identity.v1.AuthService                |CreateWebHandoff         |/tokuly.identity.v1.AuthService/CreateWebHandoff                       |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.identity.v1.ProfileService             |GetProfile               |/tokuly.identity.v1.ProfileService/GetProfile                          |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.identity.v1.ProfileService             |BatchGetUsers            |/tokuly.identity.v1.ProfileService/BatchGetUsers                       |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.identity.v1.ProfileService             |SearchUsers              |/tokuly.identity.v1.ProfileService/SearchUsers                         |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.identity.v1.ProfileService             |RecordProfileView        |/tokuly.identity.v1.ProfileService/RecordProfileView                   |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.identity.v1.ProfileService             |GetProfileViews          |/tokuly.identity.v1.ProfileService/GetProfileViews                     |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.identity.v1.ProfileService             |ListProfilePrompts       |/tokuly.identity.v1.ProfileService/ListProfilePrompts                  |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.identity.v1.ProfileService             |SuggestProfileTags       |/tokuly.identity.v1.ProfileService/SuggestProfileTags                  |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.live.v1.ClipService                    |CreateClip               |/tokuly.live.v1.ClipService/CreateClip                                 |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.live.v1.ClipService                    |GetClip                  |/tokuly.live.v1.ClipService/GetClip                                    |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.live.v1.ClipService                    |UpdateClip               |/tokuly.live.v1.ClipService/UpdateClip                                 |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.live.v1.ClipService                    |DeleteClip               |/tokuly.live.v1.ClipService/DeleteClip                                 |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.live.v1.ClipService                    |ListClips                |/tokuly.live.v1.ClipService/ListClips                                  |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.live.v1.LiveAnalyticsService           |GetRealtimeStats         |/tokuly.live.v1.LiveAnalyticsService/GetRealtimeStats                  |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.live.v1.LiveAnalyticsService           |GetStreamAnalytics       |/tokuly.live.v1.LiveAnalyticsService/GetStreamAnalytics                |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.live.v1.LiveAnalyticsService           |ListStreamReports        |/tokuly.live.v1.LiveAnalyticsService/ListStreamReports                 |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.live.v1.LiveChatService                |SendChatMessage          |/tokuly.live.v1.LiveChatService/SendChatMessage                        |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.live.v1.LiveChatService                |ListChatMessages         |/tokuly.live.v1.LiveChatService/ListChatMessages                       |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.live.v1.LiveChatService                |ListChatReplay           |/tokuly.live.v1.LiveChatService/ListChatReplay                         |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.live.v1.LiveChatService                |DeleteChatMessage        |/tokuly.live.v1.LiveChatService/DeleteChatMessage                      |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.live.v1.LiveChatService                |PinChatMessage           |/tokuly.live.v1.LiveChatService/PinChatMessage                         |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.live.v1.LiveChatService                |UnpinChatMessage         |/tokuly.live.v1.LiveChatService/UnpinChatMessage                       |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.live.v1.LiveChatService                |UpdateChatSettings       |/tokuly.live.v1.LiveChatService/UpdateChatSettings                     |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.live.v1.LiveChatService                |GetBannedWords           |/tokuly.live.v1.LiveChatService/GetBannedWords                         |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.live.v1.LiveChatService                |SetBannedWords           |/tokuly.live.v1.LiveChatService/SetBannedWords                         |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.live.v1.LiveChatService                |RestrictChatUser         |/tokuly.live.v1.LiveChatService/RestrictChatUser                       |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.live.v1.LiveChatService                |UnrestrictChatUser       |/tokuly.live.v1.LiveChatService/UnrestrictChatUser                     |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.live.v1.LiveChatService                |ListChatRestrictions     |/tokuly.live.v1.LiveChatService/ListChatRestrictions                   |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.live.v1.LiveChatService                |AddModerator             |/tokuly.live.v1.LiveChatService/AddModerator                           |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.live.v1.LiveChatService                |RemoveModerator          |/tokuly.live.v1.LiveChatService/RemoveModerator                        |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.live.v1.LiveChatService                |ListModerators           |/tokuly.live.v1.LiveChatService/ListModerators                         |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.live.v1.LiveGiftService                |GetGiftTiers             |/tokuly.live.v1.LiveGiftService/GetGiftTiers                           |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.live.v1.LiveGiftService                |SendGift                 |/tokuly.live.v1.LiveGiftService/SendGift                               |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.live.v1.LiveGiftService                |ListSentGifts            |/tokuly.live.v1.LiveGiftService/ListSentGifts                          |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.live.v1.LiveGiftService                |ListReceivedGifts        |/tokuly.live.v1.LiveGiftService/ListReceivedGifts                      |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.live.v1.LiveGiftService                |ListTopSupporters        |/tokuly.live.v1.LiveGiftService/ListTopSupporters                      |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.live.v1.LivePollService                |CreatePoll               |/tokuly.live.v1.LivePollService/CreatePoll                             |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.live.v1.LivePollService                |VotePoll                 |/tokuly.live.v1.LivePollService/VotePoll                               |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.live.v1.LivePollService                |EndPoll                  |/tokuly.live.v1.LivePollService/EndPoll                                |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.live.v1.LivePollService                |ListPolls                |/tokuly.live.v1.LivePollService/ListPolls                              |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.live.v1.LiveStreamService              |CreateStream             |/tokuly.live.v1.LiveStreamService/CreateStream                         |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.live.v1.LiveStreamService              |UpdateStream             |/tokuly.live.v1.LiveStreamService/UpdateStream                         |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.live.v1.LiveStreamService              |DeleteStream             |/tokuly.live.v1.LiveStreamService/DeleteStream                         |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.live.v1.LiveStreamService              |GetStream                |/tokuly.live.v1.LiveStreamService/GetStream                            |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.live.v1.LiveStreamService              |ListChannelStreams       |/tokuly.live.v1.LiveStreamService/ListChannelStreams                   |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.live.v1.LiveStreamService              |ListLiveStreams          |/tokuly.live.v1.LiveStreamService/ListLiveStreams                      |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.live.v1.LiveStreamService              |ListUpcomingStreams      |/tokuly.live.v1.LiveStreamService/ListUpcomingStreams                  |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.live.v1.LiveStreamService              |ListSubscribedStreams    |/tokuly.live.v1.LiveStreamService/ListSubscribedStreams                |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.live.v1.LiveStreamService              |ListFriendStreams        |/tokuly.live.v1.LiveStreamService/ListFriendStreams                    |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.live.v1.LiveStreamService              |GetIngestInfo            |/tokuly.live.v1.LiveStreamService/GetIngestInfo                        |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.live.v1.LiveStreamService              |RotateStreamKey          |/tokuly.live.v1.LiveStreamService/RotateStreamKey                      |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.live.v1.LiveStreamService              |StartStream              |/tokuly.live.v1.LiveStreamService/StartStream                          |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.live.v1.LiveStreamService              |EndStream                |/tokuly.live.v1.LiveStreamService/EndStream                            |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.live.v1.LiveStreamService              |SetReminder              |/tokuly.live.v1.LiveStreamService/SetReminder                          |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.live.v1.LiveStreamService              |ReportWatching           |/tokuly.live.v1.LiveStreamService/ReportWatching                       |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.live.v1.LiveStreamService              |ListViewers              |/tokuly.live.v1.LiveStreamService/ListViewers                          |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.live.v1.LiveStreamService              |RaidStream               |/tokuly.live.v1.LiveStreamService/RaidStream                           |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.live.v1.LiveStreamService              |GetRaidSettings          |/tokuly.live.v1.LiveStreamService/GetRaidSettings                      |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.live.v1.LiveStreamService              |SetRaidSettings          |/tokuly.live.v1.LiveStreamService/SetRaidSettings                      |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.live.v1.OverlayService                 |ListOverlayPresets       |/tokuly.live.v1.OverlayService/ListOverlayPresets                      |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.live.v1.OverlayService                 |ListOverlays             |/tokuly.live.v1.OverlayService/ListOverlays                            |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.live.v1.OverlayService                 |CreateOverlay            |/tokuly.live.v1.OverlayService/CreateOverlay                           |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.live.v1.OverlayService                 |UpdateOverlay            |/tokuly.live.v1.OverlayService/UpdateOverlay                           |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.live.v1.OverlayService                 |DeleteOverlay            |/tokuly.live.v1.OverlayService/DeleteOverlay                           |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.live.v1.OverlayService                 |RotateOverlayToken       |/tokuly.live.v1.OverlayService/RotateOverlayToken                      |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.live.v1.OverlayService                 |GetOverlay               |/tokuly.live.v1.OverlayService/GetOverlay                              |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.live.v1.OverlayService                 |SendTestAlert            |/tokuly.live.v1.OverlayService/SendTestAlert                           |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.media.v1.MediaService                  |CreateUpload             |/tokuly.media.v1.MediaService/CreateUpload                             |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.media.v1.MediaService                  |GetUploadParts           |/tokuly.media.v1.MediaService/GetUploadParts                           |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.media.v1.MediaService                  |CompleteUpload           |/tokuly.media.v1.MediaService/CompleteUpload                           |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.media.v1.MediaService                  |AbortUpload              |/tokuly.media.v1.MediaService/AbortUpload                              |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.media.v1.MediaService                  |GetAsset                 |/tokuly.media.v1.MediaService/GetAsset                                 |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.media.v1.MediaService                  |BatchGetAssets           |/tokuly.media.v1.MediaService/BatchGetAssets                           |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.media.v1.MediaService                  |WatchAsset               |/tokuly.media.v1.MediaService/WatchAsset                               |server_streaming".
          05 FILLER PIC X(161) VALUE "tokuly.media.v1.MediaService                  |DeleteAsset              |/tokuly.media.v1.MediaService/DeleteAsset                              |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.media.v1.MediaService                  |GetLinkPreview           |/tokuly.media.v1.MediaService/GetLinkPreview                           |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.moments.v1.MomentAdminService          |ListPromptRegions        |/tokuly.moments.v1.MomentAdminService/ListPromptRegions                |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.moments.v1.MomentAdminService          |SendPromptNow            |/tokuly.moments.v1.MomentAdminService/SendPromptNow                    |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.moments.v1.MomentReactionService       |React                    |/tokuly.moments.v1.MomentReactionService/React                         |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.moments.v1.MomentReactionService       |RemoveReaction           |/tokuly.moments.v1.MomentReactionService/RemoveReaction                |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.moments.v1.MomentReactionService       |ListReactions            |/tokuly.moments.v1.MomentReactionService/ListReactions                 |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.moments.v1.MomentReactionService       |ListRealmojis            |/tokuly.moments.v1.MomentReactionService/ListRealmojis                 |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.moments.v1.MomentReactionService       |SetRealmoji              |/tokuly.moments.v1.MomentReactionService/SetRealmoji                   |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.moments.v1.MomentReactionService       |DeleteRealmoji           |/tokuly.moments.v1.MomentReactionService/DeleteRealmoji                |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.moments.v1.MomentService               |GetToday                 |/tokuly.moments.v1.MomentService/GetToday                              |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.moments.v1.MomentService               |PostMoment               |/tokuly.moments.v1.MomentService/PostMoment                            |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.moments.v1.MomentService               |DeleteMoment             |/tokuly.moments.v1.MomentService/DeleteMoment                          |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.moments.v1.MomentService               |GetMoment                |/tokuly.moments.v1.MomentService/GetMoment                             |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.moments.v1.MomentService               |ListFriendMoments        |/tokuly.moments.v1.MomentService/ListFriendMoments                     |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.moments.v1.MomentService               |ListMapMoments           |/tokuly.moments.v1.MomentService/ListMapMoments                        |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.moments.v1.MomentService               |GetCalendar              |/tokuly.moments.v1.MomentService/GetCalendar                           |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.moments.v1.MomentService               |GetMomentSettings        |/tokuly.moments.v1.MomentService/GetMomentSettings                     |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.moments.v1.MomentService               |UpdateMomentSettings     |/tokuly.moments.v1.MomentService/UpdateMomentSettings                  |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.AntennaService                |CreateAntenna            |/tokuly.notes.v1.AntennaService/CreateAntenna                          |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.AntennaService                |UpdateAntenna            |/tokuly.notes.v1.AntennaService/UpdateAntenna                          |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.AntennaService                |DeleteAntenna            |/tokuly.notes.v1.AntennaService/DeleteAntenna                          |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.AntennaService                |GetAntenna               |/tokuly.notes.v1.AntennaService/GetAntenna                             |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.AntennaService                |ListAntennas             |/tokuly.notes.v1.AntennaService/ListAntennas                           |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.AntennaService                |GetAntennaTimeline       |/tokuly.notes.v1.AntennaService/GetAntennaTimeline                     |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.ClipService                   |CreateClip               |/tokuly.notes.v1.ClipService/CreateClip                                |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.ClipService                   |UpdateClip               |/tokuly.notes.v1.ClipService/UpdateClip                                |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.ClipService                   |DeleteClip               |/tokuly.notes.v1.ClipService/DeleteClip                                |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.ClipService                   |GetClip                  |/tokuly.notes.v1.ClipService/GetClip                                   |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.ClipService                   |ListClips                |/tokuly.notes.v1.ClipService/ListClips                                 |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.ClipService                   |AddNoteToClip            |/tokuly.notes.v1.ClipService/AddNoteToClip                             |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.ClipService                   |RemoveNoteFromClip       |/tokuly.notes.v1.ClipService/RemoveNoteFromClip                        |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.ClipService                   |GetClipNotes             |/tokuly.notes.v1.ClipService/GetClipNotes                              |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.ClipService                   |ListNoteClips            |/tokuly.notes.v1.ClipService/ListNoteClips                             |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.NoteChannelService            |CreateChannel            |/tokuly.notes.v1.NoteChannelService/CreateChannel                      |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.NoteChannelService            |UpdateChannel            |/tokuly.notes.v1.NoteChannelService/UpdateChannel                      |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.NoteChannelService            |ArchiveChannel           |/tokuly.notes.v1.NoteChannelService/ArchiveChannel                     |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.NoteChannelService            |GetChannel               |/tokuly.notes.v1.NoteChannelService/GetChannel                         |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.NoteChannelService            |ListChannels             |/tokuly.notes.v1.NoteChannelService/ListChannels                       |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.NoteChannelService            |FollowChannel            |/tokuly.notes.v1.NoteChannelService/FollowChannel                      |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.NoteChannelService            |UnfollowChannel          |/tokuly.notes.v1.NoteChannelService/UnfollowChannel                    |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.NoteChannelService            |AddChannelModerator      |/tokuly.notes.v1.NoteChannelService/AddChannelModerator                |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.NoteChannelService            |RemoveChannelModerator   |/tokuly.notes.v1.NoteChannelService/RemoveChannelModerator             |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.NoteChannelService            |ListChannelModerators    |/tokuly.notes.v1.NoteChannelService/ListChannelModerators              |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.NoteChannelService            |PinChannelNote           |/tokuly.notes.v1.NoteChannelService/PinChannelNote                     |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.NoteChannelService            |UnpinChannelNote         |/tokuly.notes.v1.NoteChannelService/UnpinChannelNote                   |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.NoteChannelService            |RemoveChannelNote        |/tokuly.notes.v1.NoteChannelService/RemoveChannelNote                  |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.NoteChannelService            |GetChannelTimeline       |/tokuly.notes.v1.NoteChannelService/GetChannelTimeline                 |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.NoteDraftService              |SaveDraft                |/tokuly.notes.v1.NoteDraftService/SaveDraft                            |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.NoteDraftService              |GetDraft                 |/tokuly.notes.v1.NoteDraftService/GetDraft                             |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.NoteDraftService              |ListDrafts               |/tokuly.notes.v1.NoteDraftService/ListDrafts                           |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.NoteDraftService              |DeleteDraft              |/tokuly.notes.v1.NoteDraftService/DeleteDraft                          |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.NoteDraftService              |PublishDraft             |/tokuly.notes.v1.NoteDraftService/PublishDraft                         |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.NoteListService               |CreateList               |/tokuly.notes.v1.NoteListService/CreateList                            |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.NoteListService               |UpdateList               |/tokuly.notes.v1.NoteListService/UpdateList                            |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.NoteListService               |DeleteList               |/tokuly.notes.v1.NoteListService/DeleteList                            |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.NoteListService               |GetList                  |/tokuly.notes.v1.NoteListService/GetList                               |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.NoteListService               |ListLists                |/tokuly.notes.v1.NoteListService/ListLists                             |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.NoteListService               |ListFollowedLists        |/tokuly.notes.v1.NoteListService/ListFollowedLists                     |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.NoteListService               |ListListsContainingMe    |/tokuly.notes.v1.NoteListService/ListListsContainingMe                 |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.NoteListService               |AddListMembers           |/tokuly.notes.v1.NoteListService/AddListMembers                        |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.NoteListService               |RemoveListMembers        |/tokuly.notes.v1.NoteListService/RemoveListMembers                     |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.NoteListService               |ListListMembers          |/tokuly.notes.v1.NoteListService/ListListMembers                       |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.NoteListService               |LeaveList                |/tokuly.notes.v1.NoteListService/LeaveList                             |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.NoteListService               |FollowList               |/tokuly.notes.v1.NoteListService/FollowList                            |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.NoteListService               |UnfollowList             |/tokuly.notes.v1.NoteListService/UnfollowList                          |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.NoteListService               |GetListTimeline          |/tokuly.notes.v1.NoteListService/GetListTimeline                       |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.NoteMuteService               |GetMuteSettings          |/tokuly.notes.v1.NoteMuteService/GetMuteSettings                       |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.NoteMuteService               |UpdateMutedWords         |/tokuly.notes.v1.NoteMuteService/UpdateMutedWords                      |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.NoteMuteService               |MuteThread               |/tokuly.notes.v1.NoteMuteService/MuteThread                            |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.NoteMuteService               |UnmuteThread             |/tokuly.notes.v1.NoteMuteService/UnmuteThread                          |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.NoteMuteService               |HideRenotesFrom          |/tokuly.notes.v1.NoteMuteService/HideRenotesFrom                       |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.NoteMuteService               |ShowRenotesFrom          |/tokuly.notes.v1.NoteMuteService/ShowRenotesFrom                       |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.NoteService                   |GetNoteRules             |/tokuly.notes.v1.NoteService/GetNoteRules                              |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.NoteService                   |AgreeToNoteRules         |/tokuly.notes.v1.NoteService/AgreeToNoteRules                          |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.NoteService                   |CreateNote               |/tokuly.notes.v1.NoteService/CreateNote                                |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.NoteService                   |DeleteNote               |/tokuly.notes.v1.NoteService/DeleteNote                                |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.NoteService                   |SetNoteVisibility        |/tokuly.notes.v1.NoteService/SetNoteVisibility                         |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.NoteService                   |PinNote                  |/tokuly.notes.v1.NoteService/PinNote                                   |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.NoteService                   |UnpinNote                |/tokuly.notes.v1.NoteService/UnpinNote                                 |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.NoteService                   |EditNote                 |/tokuly.notes.v1.NoteService/EditNote                                  |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.NoteService                   |ListNoteEdits            |/tokuly.notes.v1.NoteService/ListNoteEdits                             |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.NoteService                   |RedraftNote              |/tokuly.notes.v1.NoteService/RedraftNote                               |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.NoteService                   |VotePoll                 |/tokuly.notes.v1.NoteService/VotePoll                                  |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.NoteService                   |GetNoteAnalytics         |/tokuly.notes.v1.NoteService/GetNoteAnalytics                          |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.NoteService                   |GetNote                  |/tokuly.notes.v1.NoteService/GetNote                                   |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.NoteService                   |BatchGetNotes            |/tokuly.notes.v1.NoteService/BatchGetNotes                             |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.NoteService                   |GetNoteThread            |/tokuly.notes.v1.NoteService/GetNoteThread                             |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.NoteService                   |ListNoteQuotes           |/tokuly.notes.v1.NoteService/ListNoteQuotes                            |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.NoteService                   |RecordNoteViews          |/tokuly.notes.v1.NoteService/RecordNoteViews                           |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.NoteService                   |LikeNote                 |/tokuly.notes.v1.NoteService/LikeNote                                  |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.NoteService                   |UnlikeNote               |/tokuly.notes.v1.NoteService/UnlikeNote                                |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.NoteService                   |RenoteNote               |/tokuly.notes.v1.NoteService/RenoteNote                                |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.NoteService                   |UndoRenote               |/tokuly.notes.v1.NoteService/UndoRenote                                |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.NoteService                   |ListNoteLikers           |/tokuly.notes.v1.NoteService/ListNoteLikers                            |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.NoteService                   |ListNoteRenoters         |/tokuly.notes.v1.NoteService/ListNoteRenoters                          |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.NoteService                   |GetHomeTimeline          |/tokuly.notes.v1.NoteService/GetHomeTimeline                           |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.NoteService                   |GetFollowingTimeline     |/tokuly.notes.v1.NoteService/GetFollowingTimeline                      |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.NoteService                   |GetGlobalTimeline        |/tokuly.notes.v1.NoteService/GetGlobalTimeline                         |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.NoteService                   |GetUserTimeline          |/tokuly.notes.v1.NoteService/GetUserTimeline                           |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.NoteService                   |GetHashtagTimeline       |/tokuly.notes.v1.NoteService/GetHashtagTimeline                        |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.NoteService                   |GetMentionsTimeline      |/tokuly.notes.v1.NoteService/GetMentionsTimeline                       |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.NoteService                   |ListTrendingHashtags     |/tokuly.notes.v1.NoteService/ListTrendingHashtags                      |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.NoteService                   |ListTrendingNotes        |/tokuly.notes.v1.NoteService/ListTrendingNotes                         |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.NoteService                   |SearchHashtags           |/tokuly.notes.v1.NoteService/SearchHashtags                            |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.StoryService                  |CreateStory              |/tokuly.notes.v1.StoryService/CreateStory                              |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.StoryService                  |DeleteStory              |/tokuly.notes.v1.StoryService/DeleteStory                              |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.StoryService                  |GetStory                 |/tokuly.notes.v1.StoryService/GetStory                                 |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.StoryService                  |GetStoryTray             |/tokuly.notes.v1.StoryService/GetStoryTray                             |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.StoryService                  |ListUserStories          |/tokuly.notes.v1.StoryService/ListUserStories                          |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.StoryService                  |MarkStoryViewed          |/tokuly.notes.v1.StoryService/MarkStoryViewed                          |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.StoryService                  |ListStoryViewers         |/tokuly.notes.v1.StoryService/ListStoryViewers                         |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.StoryService                  |ReactToStory             |/tokuly.notes.v1.StoryService/ReactToStory                             |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.StoryService                  |RemoveStoryReaction      |/tokuly.notes.v1.StoryService/RemoveStoryReaction                      |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.StoryService                  |GetStoryCalendar         |/tokuly.notes.v1.StoryService/GetStoryCalendar                         |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.StoryService                  |ListArchivedStories      |/tokuly.notes.v1.StoryService/ListArchivedStories                      |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.StoryService                  |CreateHighlight          |/tokuly.notes.v1.StoryService/CreateHighlight                          |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.StoryService                  |UpdateHighlight          |/tokuly.notes.v1.StoryService/UpdateHighlight                          |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.StoryService                  |DeleteHighlight          |/tokuly.notes.v1.StoryService/DeleteHighlight                          |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.StoryService                  |ReorderHighlights        |/tokuly.notes.v1.StoryService/ReorderHighlights                        |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.StoryService                  |ListHighlights           |/tokuly.notes.v1.StoryService/ListHighlights                           |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notes.v1.StoryService                  |GetHighlight             |/tokuly.notes.v1.StoryService/GetHighlight                             |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notify.v1.InboxService                 |ListNotifications        |/tokuly.notify.v1.InboxService/ListNotifications                       |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notify.v1.InboxService                 |GetUnreadCount           |/tokuly.notify.v1.InboxService/GetUnreadCount                          |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notify.v1.InboxService                 |MarkRead                 |/tokuly.notify.v1.InboxService/MarkRead                                |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notify.v1.InboxService                 |DeleteNotifications      |/tokuly.notify.v1.InboxService/DeleteNotifications                     |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notify.v1.InboxService                 |ClearNotifications       |/tokuly.notify.v1.InboxService/ClearNotifications                      |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notify.v1.PreferencesService           |GetPreferences           |/tokuly.notify.v1.PreferencesService/GetPreferences                    |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notify.v1.PreferencesService           |UpdatePreferences        |/tokuly.notify.v1.PreferencesService/UpdatePreferences                 |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notify.v1.PreferencesService           |PausePush                |/tokuly.notify.v1.PreferencesService/PausePush                         |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notify.v1.PreferencesService           |ResumePush               |/tokuly.notify.v1.PreferencesService/ResumePush                        |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notify.v1.PreferencesService           |MuteUser                 |/tokuly.notify.v1.PreferencesService/MuteUser                          |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notify.v1.PreferencesService           |UnmuteUser               |/tokuly.notify.v1.PreferencesService/UnmuteUser                        |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notify.v1.PreferencesService           |ListMutedUsers           |/tokuly.notify.v1.PreferencesService/ListMutedUsers                    |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notify.v1.PushService                  |GetPushConfig            |/tokuly.notify.v1.PushService/GetPushConfig                            |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notify.v1.PushService                  |RegisterDevice           |/tokuly.notify.v1.PushService/RegisterDevice                           |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notify.v1.PushService                  |UnregisterDevice         |/tokuly.notify.v1.PushService/UnregisterDevice                         |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notify.v1.PushService                  |ListDevices              |/tokuly.notify.v1.PushService/ListDevices                              |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.notify.v1.PushService                  |SendTestPush             |/tokuly.notify.v1.PushService/SendTestPush                             |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.plans.v1.AnniversaryService            |CreateCountdown          |/tokuly.plans.v1.AnniversaryService/CreateCountdown                    |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.plans.v1.AnniversaryService            |UpdateCountdown          |/tokuly.plans.v1.AnniversaryService/UpdateCountdown                    |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.plans.v1.AnniversaryService            |DeleteCountdown          |/tokuly.plans.v1.AnniversaryService/DeleteCountdown                    |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.plans.v1.AnniversaryService            |GetCountdown             |/tokuly.plans.v1.AnniversaryService/GetCountdown                       |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.plans.v1.AnniversaryService            |ListCountdowns           |/tokuly.plans.v1.AnniversaryService/ListCountdowns                     |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.plans.v1.AnniversaryService            |StartFriendshipCounter   |/tokuly.plans.v1.AnniversaryService/StartFriendshipCounter             |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.plans.v1.AnniversaryService            |InviteCouple             |/tokuly.plans.v1.AnniversaryService/InviteCouple                       |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.plans.v1.AnniversaryService            |RespondCoupleInvite      |/tokuly.plans.v1.AnniversaryService/RespondCoupleInvite                |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.plans.v1.AnniversaryService            |UpdateAnniversary        |/tokuly.plans.v1.AnniversaryService/UpdateAnniversary                  |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.plans.v1.AnniversaryService            |EndAnniversary           |/tokuly.plans.v1.AnniversaryService/EndAnniversary                     |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.plans.v1.AnniversaryService            |ListAnniversaries        |/tokuly.plans.v1.AnniversaryService/ListAnniversaries                  |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.plans.v1.AnniversaryService            |ListBirthdays            |/tokuly.plans.v1.AnniversaryService/ListBirthdays                      |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.plans.v1.AnniversaryService            |GetPlansSettings         |/tokuly.plans.v1.AnniversaryService/GetPlansSettings                   |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.plans.v1.AnniversaryService            |UpdatePlansSettings      |/tokuly.plans.v1.AnniversaryService/UpdatePlansSettings                |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.plans.v1.CalendarService               |GetCalendar              |/tokuly.plans.v1.CalendarService/GetCalendar                           |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.plans.v1.FreeService                   |SetFreeStatus            |/tokuly.plans.v1.FreeService/SetFreeStatus                             |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.plans.v1.FreeService                   |ClearFreeStatus          |/tokuly.plans.v1.FreeService/ClearFreeStatus                           |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.plans.v1.FreeService                   |GetFreeStatus            |/tokuly.plans.v1.FreeService/GetFreeStatus                             |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.plans.v1.FreeService                   |ListFreeFriends          |/tokuly.plans.v1.FreeService/ListFreeFriends                           |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.plans.v1.FreeService                   |AnswerFreeStatus         |/tokuly.plans.v1.FreeService/AnswerFreeStatus                          |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.plans.v1.FreeService                   |ListFreeAnswers          |/tokuly.plans.v1.FreeService/ListFreeAnswers                           |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.plans.v1.FreeService                   |SetFreeAlert             |/tokuly.plans.v1.FreeService/SetFreeAlert                              |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.plans.v1.FreeService                   |ListFreeAlerts           |/tokuly.plans.v1.FreeService/ListFreeAlerts                            |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.plans.v1.PlanService                   |CreatePlan               |/tokuly.plans.v1.PlanService/CreatePlan                                |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.plans.v1.PlanService                   |GetPlan                  |/tokuly.plans.v1.PlanService/GetPlan                                   |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.plans.v1.PlanService                   |UpdatePlan               |/tokuly.plans.v1.PlanService/UpdatePlan                                |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.plans.v1.PlanService                   |CancelPlan               |/tokuly.plans.v1.PlanService/CancelPlan                                |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.plans.v1.PlanService                   |ListPlans                |/tokuly.plans.v1.PlanService/ListPlans                                 |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.plans.v1.PlanService                   |InviteToPlan             |/tokuly.plans.v1.PlanService/InviteToPlan                              |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.plans.v1.PlanService                   |RemovePlanParticipant    |/tokuly.plans.v1.PlanService/RemovePlanParticipant                     |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.plans.v1.PlanService                   |LeavePlan                |/tokuly.plans.v1.PlanService/LeavePlan                                 |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.plans.v1.PlanService                   |SetPlanRole              |/tokuly.plans.v1.PlanService/SetPlanRole                               |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.plans.v1.PlanService                   |RespondToPlan            |/tokuly.plans.v1.PlanService/RespondToPlan                             |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.plans.v1.PlanService                   |AddChecklistItem         |/tokuly.plans.v1.PlanService/AddChecklistItem                          |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.plans.v1.PlanService                   |UpdateChecklistItem      |/tokuly.plans.v1.PlanService/UpdateChecklistItem                       |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.plans.v1.PlanService                   |RemoveChecklistItem      |/tokuly.plans.v1.PlanService/RemoveChecklistItem                       |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.plans.v1.PlanService                   |AddExpense               |/tokuly.plans.v1.PlanService/AddExpense                                |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.plans.v1.PlanService                   |UpdateExpense            |/tokuly.plans.v1.PlanService/UpdateExpense                             |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.plans.v1.PlanService                   |RemoveExpense            |/tokuly.plans.v1.PlanService/RemoveExpense                             |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.plans.v1.PlanService                   |ListExpenses             |/tokuly.plans.v1.PlanService/ListExpenses                              |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.plans.v1.PlanService                   |GetSplit                 |/tokuly.plans.v1.PlanService/GetSplit                                  |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.plans.v1.PlanService                   |SettleTransfer           |/tokuly.plans.v1.PlanService/SettleTransfer                            |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.plans.v1.PlanService                   |RemoveSettlement         |/tokuly.plans.v1.PlanService/RemoveSettlement                          |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.plans.v1.PollService                   |CreatePoll               |/tokuly.plans.v1.PollService/CreatePoll                                |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.plans.v1.PollService                   |GetPoll                  |/tokuly.plans.v1.PollService/GetPoll                                   |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.plans.v1.PollService                   |UpdatePoll               |/tokuly.plans.v1.PollService/UpdatePoll                                |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.plans.v1.PollService                   |ListPolls                |/tokuly.plans.v1.PollService/ListPolls                                 |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.plans.v1.PollService                   |InviteToPoll             |/tokuly.plans.v1.PollService/InviteToPoll                              |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.plans.v1.PollService                   |AnswerPoll               |/tokuly.plans.v1.PollService/AnswerPoll                                |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.plans.v1.PollService                   |ClosePoll                |/tokuly.plans.v1.PollService/ClosePoll                                 |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.plans.v1.PollService                   |ReopenPoll               |/tokuly.plans.v1.PollService/ReopenPoll                                |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.plans.v1.PollService                   |FinalizePoll             |/tokuly.plans.v1.PollService/FinalizePoll                              |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.plans.v1.PollService                   |DeletePoll               |/tokuly.plans.v1.PollService/DeletePoll                                |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.plans.v1.PollService                   |LeavePoll                |/tokuly.plans.v1.PollService/LeavePoll                                 |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.plans.v1.PollService                   |RemovePollParticipant    |/tokuly.plans.v1.PollService/RemovePollParticipant                     |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.plans.v1.PollService                   |RemindPollParticipants   |/tokuly.plans.v1.PollService/RemindPollParticipants                    |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.quest.v1.BadgeService                  |ListBadgeCatalog         |/tokuly.quest.v1.BadgeService/ListBadgeCatalog                         |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.quest.v1.BadgeService                  |GetBadge                 |/tokuly.quest.v1.BadgeService/GetBadge                                 |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.quest.v1.BadgeService                  |ListUserBadges           |/tokuly.quest.v1.BadgeService/ListUserBadges                           |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.quest.v1.BadgeService                  |SetShowcase              |/tokuly.quest.v1.BadgeService/SetShowcase                              |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.quest.v1.BadgeService                  |SetTitle                 |/tokuly.quest.v1.BadgeService/SetTitle                                 |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.quest.v1.LeaderboardService            |ListLeaderboards         |/tokuly.quest.v1.LeaderboardService/ListLeaderboards                   |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.quest.v1.LeaderboardService            |GetLeaderboard           |/tokuly.quest.v1.LeaderboardService/GetLeaderboard                     |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.quest.v1.LeaderboardService            |GetSeason                |/tokuly.quest.v1.LeaderboardService/GetSeason                          |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.quest.v1.LeaderboardService            |ListSeasonResults        |/tokuly.quest.v1.LeaderboardService/ListSeasonResults                  |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.quest.v1.MissionService                |ListMissions             |/tokuly.quest.v1.MissionService/ListMissions                           |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.quest.v1.MissionService                |ClaimMission             |/tokuly.quest.v1.MissionService/ClaimMission                           |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.quest.v1.MissionService                |RerollMission            |/tokuly.quest.v1.MissionService/RerollMission                          |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.quest.v1.QuestAdminService             |AwardBadge               |/tokuly.quest.v1.QuestAdminService/AwardBadge                          |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.quest.v1.QuestAdminService             |RevokeBadge              |/tokuly.quest.v1.QuestAdminService/RevokeBadge                         |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.quest.v1.QuestAdminService             |ListBadgeActions         |/tokuly.quest.v1.QuestAdminService/ListBadgeActions                    |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.quest.v1.QuestService                  |GetProgress              |/tokuly.quest.v1.QuestService/GetProgress                              |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.quest.v1.QuestService                  |ListXpHistory            |/tokuly.quest.v1.QuestService/ListXpHistory                            |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.quest.v1.QuestService                  |ListEarningRules         |/tokuly.quest.v1.QuestService/ListEarningRules                         |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.quest.v1.QuestService                  |GetProfile               |/tokuly.quest.v1.QuestService/GetProfile                               |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.quest.v1.QuestService                  |GetPreferences           |/tokuly.quest.v1.QuestService/GetPreferences                           |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.quest.v1.QuestService                  |UpdatePreferences        |/tokuly.quest.v1.QuestService/UpdatePreferences                        |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.quest.v1.StreakService                 |ListStreaks              |/tokuly.quest.v1.StreakService/ListStreaks                             |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.quest.v1.StreakService                 |GetStreak                |/tokuly.quest.v1.StreakService/GetStreak                               |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.quest.v1.StreakService                 |RestoreStreak            |/tokuly.quest.v1.StreakService/RestoreStreak                           |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.realtime.v1.RealtimeService            |GetEndpoints             |/tokuly.realtime.v1.RealtimeService/GetEndpoints                       |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.school.v1.AssignmentService            |ListAssignments          |/tokuly.school.v1.AssignmentService/ListAssignments                    |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.school.v1.AssignmentService            |CreateAssignment         |/tokuly.school.v1.AssignmentService/CreateAssignment                   |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.school.v1.AssignmentService            |UpdateAssignment         |/tokuly.school.v1.AssignmentService/UpdateAssignment                   |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.school.v1.AssignmentService            |DeleteAssignment         |/tokuly.school.v1.AssignmentService/DeleteAssignment                   |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.school.v1.ExamService                  |ListExams                |/tokuly.school.v1.ExamService/ListExams                                |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.school.v1.ExamService                  |GetExam                  |/tokuly.school.v1.ExamService/GetExam                                  |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.school.v1.ExamService                  |CreateExam               |/tokuly.school.v1.ExamService/CreateExam                               |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.school.v1.ExamService                  |UpdateExam               |/tokuly.school.v1.ExamService/UpdateExam                               |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.school.v1.ExamService                  |DeleteExam               |/tokuly.school.v1.ExamService/DeleteExam                               |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.school.v1.ExamService                  |PutExamSubject           |/tokuly.school.v1.ExamService/PutExamSubject                           |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.school.v1.ExamService                  |DeleteExamSubject        |/tokuly.school.v1.ExamService/DeleteExamSubject                        |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.school.v1.ExamService                  |SetExamResult            |/tokuly.school.v1.ExamService/SetExamResult                            |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.school.v1.SchoolService                |GetSchoolSettings        |/tokuly.school.v1.SchoolService/GetSchoolSettings                      |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.school.v1.SchoolService                |UpdateSchoolSettings     |/tokuly.school.v1.SchoolService/UpdateSchoolSettings                   |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.school.v1.StudyRoomService             |CreateStudyRoom          |/tokuly.school.v1.StudyRoomService/CreateStudyRoom                     |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.school.v1.StudyRoomService             |GetStudyRoom             |/tokuly.school.v1.StudyRoomService/GetStudyRoom                        |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.school.v1.StudyRoomService             |UpdateStudyRoom          |/tokuly.school.v1.StudyRoomService/UpdateStudyRoom                     |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.school.v1.StudyRoomService             |CloseStudyRoom           |/tokuly.school.v1.StudyRoomService/CloseStudyRoom                      |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.school.v1.StudyRoomService             |ListStudyRooms           |/tokuly.school.v1.StudyRoomService/ListStudyRooms                      |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.school.v1.StudyRoomService             |JoinStudyRoom            |/tokuly.school.v1.StudyRoomService/JoinStudyRoom                       |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.school.v1.StudyRoomService             |LeaveStudyRoom           |/tokuly.school.v1.StudyRoomService/LeaveStudyRoom                      |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.school.v1.StudyRoomService             |SetStudyRoomSubject      |/tokuly.school.v1.StudyRoomService/SetStudyRoomSubject                 |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.school.v1.StudyRoomService             |ControlStudyRoomTimer    |/tokuly.school.v1.StudyRoomService/ControlStudyRoomTimer               |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.school.v1.StudyRoomService             |SendStudyRoomReaction    |/tokuly.school.v1.StudyRoomService/SendStudyRoomReaction               |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.school.v1.StudyRoomService             |InviteToStudyRoom        |/tokuly.school.v1.StudyRoomService/InviteToStudyRoom                   |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.school.v1.StudyRoomService             |UninviteFromStudyRoom    |/tokuly.school.v1.StudyRoomService/UninviteFromStudyRoom               |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.school.v1.StudyRoomService             |RemoveStudyRoomMember    |/tokuly.school.v1.StudyRoomService/RemoveStudyRoomMember               |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.school.v1.StudyService                 |StartStudySession        |/tokuly.school.v1.StudyService/StartStudySession                       |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.school.v1.StudyService                 |PauseStudySession        |/tokuly.school.v1.StudyService/PauseStudySession                       |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.school.v1.StudyService                 |ResumeStudySession       |/tokuly.school.v1.StudyService/ResumeStudySession                      |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.school.v1.StudyService                 |StopStudySession         |/tokuly.school.v1.StudyService/StopStudySession                        |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.school.v1.StudyService                 |HeartbeatStudySession    |/tokuly.school.v1.StudyService/HeartbeatStudySession                   |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.school.v1.StudyService                 |SkipStudyPhase           |/tokuly.school.v1.StudyService/SkipStudyPhase                          |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.school.v1.StudyService                 |GetCurrentStudySession   |/tokuly.school.v1.StudyService/GetCurrentStudySession                  |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.school.v1.StudyService                 |LogStudySession          |/tokuly.school.v1.StudyService/LogStudySession                         |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.school.v1.StudyService                 |UpdateStudySession       |/tokuly.school.v1.StudyService/UpdateStudySession                      |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.school.v1.StudyService                 |DeleteStudySession       |/tokuly.school.v1.StudyService/DeleteStudySession                      |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.school.v1.StudyService                 |ListStudySessions        |/tokuly.school.v1.StudyService/ListStudySessions                       |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.school.v1.StudyService                 |GetStudySummary          |/tokuly.school.v1.StudyService/GetStudySummary                         |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.school.v1.StudyService                 |GetStudyProgress         |/tokuly.school.v1.StudyService/GetStudyProgress                        |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.school.v1.StudyService                 |GetStudyHeatmap          |/tokuly.school.v1.StudyService/GetStudyHeatmap                         |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.school.v1.StudyService                 |ListStudyingFriends      |/tokuly.school.v1.StudyService/ListStudyingFriends                     |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.school.v1.StudyService                 |GetStudyRanking          |/tokuly.school.v1.StudyService/GetStudyRanking                         |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.school.v1.StudyService                 |CheerStudy               |/tokuly.school.v1.StudyService/CheerStudy                              |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.school.v1.StudyService                 |ListStudyCheers          |/tokuly.school.v1.StudyService/ListStudyCheers                         |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.school.v1.TimetableService             |ListLayoutPresets        |/tokuly.school.v1.TimetableService/ListLayoutPresets                   |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.school.v1.TimetableService             |ListSubjects             |/tokuly.school.v1.TimetableService/ListSubjects                        |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.school.v1.TimetableService             |CreateSubject            |/tokuly.school.v1.TimetableService/CreateSubject                       |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.school.v1.TimetableService             |UpdateSubject            |/tokuly.school.v1.TimetableService/UpdateSubject                       |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.school.v1.TimetableService             |DeleteSubject            |/tokuly.school.v1.TimetableService/DeleteSubject                       |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.school.v1.TimetableService             |ListTerms                |/tokuly.school.v1.TimetableService/ListTerms                           |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.school.v1.TimetableService             |GetTerm                  |/tokuly.school.v1.TimetableService/GetTerm                             |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.school.v1.TimetableService             |CreateTerm               |/tokuly.school.v1.TimetableService/CreateTerm                          |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.school.v1.TimetableService             |UpdateTerm               |/tokuly.school.v1.TimetableService/UpdateTerm                          |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.school.v1.TimetableService             |DeleteTerm               |/tokuly.school.v1.TimetableService/DeleteTerm                          |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.school.v1.TimetableService             |PutTimetableEntries      |/tokuly.school.v1.TimetableService/PutTimetableEntries                 |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.school.v1.TimetableService             |DeleteTimetableEntries   |/tokuly.school.v1.TimetableService/DeleteTimetableEntries              |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.school.v1.TimetableService             |CreateTimetableChange    |/tokuly.school.v1.TimetableService/CreateTimetableChange               |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.school.v1.TimetableService             |DeleteTimetableChange    |/tokuly.school.v1.TimetableService/DeleteTimetableChange               |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.school.v1.TimetableService             |CreateDayOverride        |/tokuly.school.v1.TimetableService/CreateDayOverride                   |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.school.v1.TimetableService             |DeleteDayOverride        |/tokuly.school.v1.TimetableService/DeleteDayOverride                   |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.school.v1.TimetableService             |GetDay                   |/tokuly.school.v1.TimetableService/GetDay                              |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.school.v1.TimetableService             |ListDays                 |/tokuly.school.v1.TimetableService/ListDays                            |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.school.v1.TimetableService             |GetNow                   |/tokuly.school.v1.TimetableService/GetNow                              |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.school.v1.TimetableService             |ListFriendTimetables     |/tokuly.school.v1.TimetableService/ListFriendTimetables                |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.school.v1.TimetableService             |GetFriendTimetable       |/tokuly.school.v1.TimetableService/GetFriendTimetable                  |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.school.v1.TimetableService             |CopyFriendTimetable      |/tokuly.school.v1.TimetableService/CopyFriendTimetable                 |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.school.v1.TimetableService             |FindCommonFreePeriods    |/tokuly.school.v1.TimetableService/FindCommonFreePeriods               |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.search.v1.SearchAdminService           |GetIndexStats            |/tokuly.search.v1.SearchAdminService/GetIndexStats                     |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.search.v1.SearchAdminService           |Reindex                  |/tokuly.search.v1.SearchAdminService/Reindex                           |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.search.v1.SearchAdminService           |DeleteDocument           |/tokuly.search.v1.SearchAdminService/DeleteDocument                    |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.search.v1.SearchAdminService           |ListBlockedTerms         |/tokuly.search.v1.SearchAdminService/ListBlockedTerms                  |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.search.v1.SearchAdminService           |AddBlockedTerm           |/tokuly.search.v1.SearchAdminService/AddBlockedTerm                    |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.search.v1.SearchAdminService           |RemoveBlockedTerm        |/tokuly.search.v1.SearchAdminService/RemoveBlockedTerm                 |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.search.v1.SearchAdminService           |ListSynonymGroups        |/tokuly.search.v1.SearchAdminService/ListSynonymGroups                 |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.search.v1.SearchAdminService           |SaveSynonymGroup         |/tokuly.search.v1.SearchAdminService/SaveSynonymGroup                  |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.search.v1.SearchAdminService           |DeleteSynonymGroup       |/tokuly.search.v1.SearchAdminService/DeleteSynonymGroup                |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.search.v1.SearchService                |Search                   |/tokuly.search.v1.SearchService/Search                                 |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.search.v1.SearchService                |Suggest                  |/tokuly.search.v1.SearchService/Suggest                                |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.search.v1.SearchService                |GetTrending              |/tokuly.search.v1.SearchService/GetTrending                            |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.search.v1.SearchService                |ListRecentSearches       |/tokuly.search.v1.SearchService/ListRecentSearches                     |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.search.v1.SearchService                |DeleteRecentSearch       |/tokuly.search.v1.SearchService/DeleteRecentSearch                     |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.search.v1.SearchService                |ClearRecentSearches      |/tokuly.search.v1.SearchService/ClearRecentSearches                    |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.search.v1.SearchService                |SetHistoryPaused         |/tokuly.search.v1.SearchService/SetHistoryPaused                       |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.shorts.v1.ShortAnalyticsService        |GetShortAnalytics        |/tokuly.shorts.v1.ShortAnalyticsService/GetShortAnalytics              |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.shorts.v1.ShortAnalyticsService        |GetChannelShortsAnalytics|/tokuly.shorts.v1.ShortAnalyticsService/GetChannelShortsAnalytics      |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.shorts.v1.ShortDiscoveryService        |ListChannelShorts        |/tokuly.shorts.v1.ShortDiscoveryService/ListChannelShorts              |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.shorts.v1.ShortDiscoveryService        |ListUserShorts           |/tokuly.shorts.v1.ShortDiscoveryService/ListUserShorts                 |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.shorts.v1.ShortDiscoveryService        |GetHashtag               |/tokuly.shorts.v1.ShortDiscoveryService/GetHashtag                     |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.shorts.v1.ShortDiscoveryService        |ListHashtagShorts        |/tokuly.shorts.v1.ShortDiscoveryService/ListHashtagShorts              |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.shorts.v1.ShortDiscoveryService        |ListTrendingHashtags     |/tokuly.shorts.v1.ShortDiscoveryService/ListTrendingHashtags           |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.shorts.v1.ShortDiscoveryService        |SuggestHashtags          |/tokuly.shorts.v1.ShortDiscoveryService/SuggestHashtags                |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.shorts.v1.ShortDiscoveryService        |GetSound                 |/tokuly.shorts.v1.ShortDiscoveryService/GetSound                       |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.shorts.v1.ShortDiscoveryService        |ListSoundShorts          |/tokuly.shorts.v1.ShortDiscoveryService/ListSoundShorts                |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.shorts.v1.ShortDiscoveryService        |SuggestSounds            |/tokuly.shorts.v1.ShortDiscoveryService/SuggestSounds                  |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.shorts.v1.ShortFeedService             |GetForYouFeed            |/tokuly.shorts.v1.ShortFeedService/GetForYouFeed                       |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.shorts.v1.ShortFeedService             |GetFollowingFeed         |/tokuly.shorts.v1.ShortFeedService/GetFollowingFeed                    |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.shorts.v1.ShortFeedService             |GetFriendsFeed           |/tokuly.shorts.v1.ShortFeedService/GetFriendsFeed                      |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.shorts.v1.ShortFeedService             |ReportPlayback           |/tokuly.shorts.v1.ShortFeedService/ReportPlayback                      |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.shorts.v1.ShortFeedService             |MarkNotInterested        |/tokuly.shorts.v1.ShortFeedService/MarkNotInterested                   |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.shorts.v1.ShortFeedService             |UndoNotInterested        |/tokuly.shorts.v1.ShortFeedService/UndoNotInterested                   |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.shorts.v1.ShortService                 |CreateShort              |/tokuly.shorts.v1.ShortService/CreateShort                             |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.shorts.v1.ShortService                 |UpdateShort              |/tokuly.shorts.v1.ShortService/UpdateShort                             |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.shorts.v1.ShortService                 |DeleteShort              |/tokuly.shorts.v1.ShortService/DeleteShort                             |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.shorts.v1.ShortService                 |GetShort                 |/tokuly.shorts.v1.ShortService/GetShort                                |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.shorts.v1.ShortService                 |BatchGetShorts           |/tokuly.shorts.v1.ShortService/BatchGetShorts                          |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.shorts.v1.ShortService                 |ListMyShorts             |/tokuly.shorts.v1.ShortService/ListMyShorts                            |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.shorts.v1.ShortService                 |PinShort                 |/tokuly.shorts.v1.ShortService/PinShort                                |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.shorts.v1.ShortService                 |UnpinShort               |/tokuly.shorts.v1.ShortService/UnpinShort                              |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.shorts.v1.ShortService                 |SaveShort                |/tokuly.shorts.v1.ShortService/SaveShort                               |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.shorts.v1.ShortService                 |UnsaveShort              |/tokuly.shorts.v1.ShortService/UnsaveShort                             |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.shorts.v1.ShortService                 |ListSavedShorts          |/tokuly.shorts.v1.ShortService/ListSavedShorts                         |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.shorts.v1.ShortService                 |ListLikedShorts          |/tokuly.shorts.v1.ShortService/ListLikedShorts                         |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.shorts.v1.ShortService                 |ShareShort               |/tokuly.shorts.v1.ShortService/ShareShort                              |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.shorts.v1.ShortService                 |ListRemixes              |/tokuly.shorts.v1.ShortService/ListRemixes                             |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.social.v1.CircleService                |ListCircles              |/tokuly.social.v1.CircleService/ListCircles                            |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.social.v1.CircleService                |GetCircle                |/tokuly.social.v1.CircleService/GetCircle                              |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.social.v1.CircleService                |CreateCircle             |/tokuly.social.v1.CircleService/CreateCircle                           |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.social.v1.CircleService                |UpdateCircle             |/tokuly.social.v1.CircleService/UpdateCircle                           |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.social.v1.CircleService                |DeleteCircle             |/tokuly.social.v1.CircleService/DeleteCircle                           |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.social.v1.CircleService                |ReorderCircles           |/tokuly.social.v1.CircleService/ReorderCircles                         |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.social.v1.CircleService                |AddCircleMembers         |/tokuly.social.v1.CircleService/AddCircleMembers                       |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.social.v1.CircleService                |RemoveCircleMembers      |/tokuly.social.v1.CircleService/RemoveCircleMembers                    |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.social.v1.CircleService                |ListCircleMembers        |/tokuly.social.v1.CircleService/ListCircleMembers                      |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.social.v1.CircleService                |ListCircleCandidates     |/tokuly.social.v1.CircleService/ListCircleCandidates                   |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.social.v1.FollowService                |Follow                   |/tokuly.social.v1.FollowService/Follow                                 |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.social.v1.FollowService                |Unfollow                 |/tokuly.social.v1.FollowService/Unfollow                               |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.social.v1.FollowService                |RemoveFollower           |/tokuly.social.v1.FollowService/RemoveFollower                         |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.social.v1.FollowService                |ListFollowRequests       |/tokuly.social.v1.FollowService/ListFollowRequests                     |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.social.v1.FollowService                |RespondFollowRequest     |/tokuly.social.v1.FollowService/RespondFollowRequest                   |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.social.v1.FollowService                |CancelFollowRequest      |/tokuly.social.v1.FollowService/CancelFollowRequest                    |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.social.v1.FollowService                |ListFollows              |/tokuly.social.v1.FollowService/ListFollows                            |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.social.v1.FollowService                |GetFollowSummary         |/tokuly.social.v1.FollowService/GetFollowSummary                       |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.social.v1.FollowService                |UpdateFollowPrefs        |/tokuly.social.v1.FollowService/UpdateFollowPrefs                      |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.social.v1.FollowService                |GetFollowSettings        |/tokuly.social.v1.FollowService/GetFollowSettings                      |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.social.v1.FollowService                |UpdateFollowSettings     |/tokuly.social.v1.FollowService/UpdateFollowSettings                   |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.social.v1.FollowService                |ListFollowSuggestions    |/tokuly.social.v1.FollowService/ListFollowSuggestions                  |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.social.v1.FollowService                |DismissFollowSuggestion  |/tokuly.social.v1.FollowService/DismissFollowSuggestion                |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.social.v1.FriendService                |SendFriendRequest        |/tokuly.social.v1.FriendService/SendFriendRequest                      |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.social.v1.FriendService                |CancelFriendRequest      |/tokuly.social.v1.FriendService/CancelFriendRequest                    |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.social.v1.FriendService                |RespondFriendRequest     |/tokuly.social.v1.FriendService/RespondFriendRequest                   |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.social.v1.FriendService                |ListFriendRequests       |/tokuly.social.v1.FriendService/ListFriendRequests                     |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.social.v1.FriendService                |ListFriends              |/tokuly.social.v1.FriendService/ListFriends                            |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.social.v1.FriendService                |RemoveFriend             |/tokuly.social.v1.FriendService/RemoveFriend                           |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.social.v1.FriendService                |GetFriendship            |/tokuly.social.v1.FriendService/GetFriendship                          |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.social.v1.FriendService                |UpdateFriendPrefs        |/tokuly.social.v1.FriendService/UpdateFriendPrefs                      |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.social.v1.FriendService                |ListBestFriends          |/tokuly.social.v1.FriendService/ListBestFriends                        |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.social.v1.FriendService                |ListSuggestions          |/tokuly.social.v1.FriendService/ListSuggestions                        |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.social.v1.FriendService                |DismissSuggestion        |/tokuly.social.v1.FriendService/DismissSuggestion                      |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.social.v1.FriendService                |MatchContacts            |/tokuly.social.v1.FriendService/MatchContacts                          |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.social.v1.FriendService                |BlockUser                |/tokuly.social.v1.FriendService/BlockUser                              |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.social.v1.FriendService                |UnblockUser              |/tokuly.social.v1.FriendService/UnblockUser                            |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.social.v1.FriendService                |ListBlockedUsers         |/tokuly.social.v1.FriendService/ListBlockedUsers                       |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.social.v1.FriendService                |GetMyInvite              |/tokuly.social.v1.FriendService/GetMyInvite                            |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.social.v1.FriendService                |ResetMyInvite            |/tokuly.social.v1.FriendService/ResetMyInvite                          |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.social.v1.FriendService                |ResolveInvite            |/tokuly.social.v1.FriendService/ResolveInvite                          |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.social.v1.FriendService                |ListIntros               |/tokuly.social.v1.FriendService/ListIntros                             |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.social.v1.FriendService                |DiscoverNearby           |/tokuly.social.v1.FriendService/DiscoverNearby                         |server_streaming".
          05 FILLER PIC X(161) VALUE "tokuly.social.v1.InteractionService           |Bump                     |/tokuly.social.v1.InteractionService/Bump                              |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.social.v1.InteractionService           |ListBumps                |/tokuly.social.v1.InteractionService/ListBumps                         |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.social.v1.InteractionService           |Buzz                     |/tokuly.social.v1.InteractionService/Buzz                              |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.social.v1.InteractionService           |Knock                    |/tokuly.social.v1.InteractionService/Knock                             |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.social.v1.InteractionService           |SendMapReaction          |/tokuly.social.v1.InteractionService/SendMapReaction                   |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.social.v1.InteractionService           |ListPendingMapReactions  |/tokuly.social.v1.InteractionService/ListPendingMapReactions           |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.social.v1.InteractionService           |AckMapReactions          |/tokuly.social.v1.InteractionService/AckMapReactions                   |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.social.v1.InteractionService           |RecordMapView            |/tokuly.social.v1.InteractionService/RecordMapView                     |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.social.v1.InteractionService           |GetMapViews              |/tokuly.social.v1.InteractionService/GetMapViews                       |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.spaces.v1.HangoutService               |CreateHangout            |/tokuly.spaces.v1.HangoutService/CreateHangout                         |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.spaces.v1.HangoutService               |UpdateHangout            |/tokuly.spaces.v1.HangoutService/UpdateHangout                         |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.spaces.v1.HangoutService               |DeleteHangout            |/tokuly.spaces.v1.HangoutService/DeleteHangout                         |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.spaces.v1.HangoutService               |GetHangout               |/tokuly.spaces.v1.HangoutService/GetHangout                            |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.spaces.v1.HangoutService               |ListHangouts             |/tokuly.spaces.v1.HangoutService/ListHangouts                          |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.spaces.v1.HangoutService               |InviteToHangout          |/tokuly.spaces.v1.HangoutService/InviteToHangout                       |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.spaces.v1.HangoutService               |RespondToHangoutInvite   |/tokuly.spaces.v1.HangoutService/RespondToHangoutInvite                |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.spaces.v1.HangoutService               |RemoveHangoutMember      |/tokuly.spaces.v1.HangoutService/RemoveHangoutMember                   |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.spaces.v1.HangoutService               |QuitHangout              |/tokuly.spaces.v1.HangoutService/QuitHangout                           |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.spaces.v1.HangoutService               |TransferHangout          |/tokuly.spaces.v1.HangoutService/TransferHangout                       |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.spaces.v1.HangoutService               |SetHangoutMuted          |/tokuly.spaces.v1.HangoutService/SetHangoutMuted                       |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.spaces.v1.HangoutService               |JoinHangout              |/tokuly.spaces.v1.HangoutService/JoinHangout                           |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.spaces.v1.HangoutService               |LeaveHangout             |/tokuly.spaces.v1.HangoutService/LeaveHangout                          |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.spaces.v1.SpaceService                 |GetSpacesConfig          |/tokuly.spaces.v1.SpaceService/GetSpacesConfig                         |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.spaces.v1.SpaceService                 |CreateSpace              |/tokuly.spaces.v1.SpaceService/CreateSpace                             |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.spaces.v1.SpaceService                 |UpdateSpace              |/tokuly.spaces.v1.SpaceService/UpdateSpace                             |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.spaces.v1.SpaceService                 |StartSpace               |/tokuly.spaces.v1.SpaceService/StartSpace                              |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.spaces.v1.SpaceService                 |CancelSpace              |/tokuly.spaces.v1.SpaceService/CancelSpace                             |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.spaces.v1.SpaceService                 |EndSpace                 |/tokuly.spaces.v1.SpaceService/EndSpace                                |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.spaces.v1.SpaceService                 |DeleteSpace              |/tokuly.spaces.v1.SpaceService/DeleteSpace                             |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.spaces.v1.SpaceService                 |GetSpace                 |/tokuly.spaces.v1.SpaceService/GetSpace                                |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.spaces.v1.SpaceService                 |JoinSpace                |/tokuly.spaces.v1.SpaceService/JoinSpace                               |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.spaces.v1.SpaceService                 |LeaveSpace               |/tokuly.spaces.v1.SpaceService/LeaveSpace                              |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.spaces.v1.SpaceService                 |ListParticipants         |/tokuly.spaces.v1.SpaceService/ListParticipants                        |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.spaces.v1.SpaceService                 |SetHandRaised            |/tokuly.spaces.v1.SpaceService/SetHandRaised                           |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.spaces.v1.SpaceService                 |InviteToStage            |/tokuly.spaces.v1.SpaceService/InviteToStage                           |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.spaces.v1.SpaceService                 |RespondToStageInvite     |/tokuly.spaces.v1.SpaceService/RespondToStageInvite                    |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.spaces.v1.SpaceService                 |MoveToAudience           |/tokuly.spaces.v1.SpaceService/MoveToAudience                          |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.spaces.v1.SpaceService                 |SetCohost                |/tokuly.spaces.v1.SpaceService/SetCohost                               |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.spaces.v1.SpaceService                 |TransferHost             |/tokuly.spaces.v1.SpaceService/TransferHost                            |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.spaces.v1.SpaceService                 |MuteSpeaker              |/tokuly.spaces.v1.SpaceService/MuteSpeaker                             |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.spaces.v1.SpaceService                 |RemoveParticipant        |/tokuly.spaces.v1.SpaceService/RemoveParticipant                       |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.spaces.v1.SpaceService                 |UnbanUser                |/tokuly.spaces.v1.SpaceService/UnbanUser                               |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.spaces.v1.SpaceService                 |ListBans                 |/tokuly.spaces.v1.SpaceService/ListBans                                |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.spaces.v1.SpaceService                 |SendReaction             |/tokuly.spaces.v1.SpaceService/SendReaction                            |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.spaces.v1.SpaceService                 |SetPin                   |/tokuly.spaces.v1.SpaceService/SetPin                                  |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.spaces.v1.SpaceService                 |InviteToSpace            |/tokuly.spaces.v1.SpaceService/InviteToSpace                           |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.spaces.v1.SpaceService                 |RevokeSpaceInvite        |/tokuly.spaces.v1.SpaceService/RevokeSpaceInvite                       |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.spaces.v1.SpaceService                 |ListSpaceInvites         |/tokuly.spaces.v1.SpaceService/ListSpaceInvites                        |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.spaces.v1.SpaceService                 |SetReminder              |/tokuly.spaces.v1.SpaceService/SetReminder                             |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.spaces.v1.SpaceService                 |ListLiveSpaces           |/tokuly.spaces.v1.SpaceService/ListLiveSpaces                          |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.spaces.v1.SpaceService                 |ListUpcomingSpaces       |/tokuly.spaces.v1.SpaceService/ListUpcomingSpaces                      |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.spaces.v1.SpaceService                 |ListMySpaces             |/tokuly.spaces.v1.SpaceService/ListMySpaces                            |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.spaces.v1.SpaceService                 |ListPopularTags          |/tokuly.spaces.v1.SpaceService/ListPopularTags                         |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.spaces.v1.SpaceService                 |ListFriendsInRooms       |/tokuly.spaces.v1.SpaceService/ListFriendsInRooms                      |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.stamp.v1.StampLibraryService           |GetLibrary               |/tokuly.stamp.v1.StampLibraryService/GetLibrary                        |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.stamp.v1.StampLibraryService           |ListInstalledPacks       |/tokuly.stamp.v1.StampLibraryService/ListInstalledPacks                |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.stamp.v1.StampLibraryService           |InstallPack              |/tokuly.stamp.v1.StampLibraryService/InstallPack                       |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.stamp.v1.StampLibraryService           |UninstallPack            |/tokuly.stamp.v1.StampLibraryService/UninstallPack                     |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.stamp.v1.StampLibraryService           |ReorderInstalledPacks    |/tokuly.stamp.v1.StampLibraryService/ReorderInstalledPacks             |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.stamp.v1.StampLibraryService           |PurchasePack             |/tokuly.stamp.v1.StampLibraryService/PurchasePack                      |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.stamp.v1.StampLibraryService           |ListPurchasedPacks       |/tokuly.stamp.v1.StampLibraryService/ListPurchasedPacks                |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.stamp.v1.StampLibraryService           |ListFavoriteStamps       |/tokuly.stamp.v1.StampLibraryService/ListFavoriteStamps                |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.stamp.v1.StampLibraryService           |FavoriteStamp            |/tokuly.stamp.v1.StampLibraryService/FavoriteStamp                     |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.stamp.v1.StampLibraryService           |UnfavoriteStamp          |/tokuly.stamp.v1.StampLibraryService/UnfavoriteStamp                   |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.stamp.v1.StampLibraryService           |ListRecentStamps         |/tokuly.stamp.v1.StampLibraryService/ListRecentStamps                  |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.stamp.v1.StampLibraryService           |ClearRecentStamps        |/tokuly.stamp.v1.StampLibraryService/ClearRecentStamps                 |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.stamp.v1.StampLibraryService           |SaveStamp                |/tokuly.stamp.v1.StampLibraryService/SaveStamp                         |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.stamp.v1.StampLibraryService           |CutOutSubject            |/tokuly.stamp.v1.StampLibraryService/CutOutSubject                     |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.stamp.v1.StampLibraryService           |CreatePersonalStamp      |/tokuly.stamp.v1.StampLibraryService/CreatePersonalStamp               |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.stamp.v1.StampLibraryService           |ListPersonalStamps       |/tokuly.stamp.v1.StampLibraryService/ListPersonalStamps                |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.stamp.v1.StampLibraryService           |UpdatePersonalStamp      |/tokuly.stamp.v1.StampLibraryService/UpdatePersonalStamp               |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.stamp.v1.StampLibraryService           |DeletePersonalStamp      |/tokuly.stamp.v1.StampLibraryService/DeletePersonalStamp               |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.stamp.v1.StampLibraryService           |ReorderPersonalStamps    |/tokuly.stamp.v1.StampLibraryService/ReorderPersonalStamps             |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.stamp.v1.StampLibraryService           |SearchLibraryStamps      |/tokuly.stamp.v1.StampLibraryService/SearchLibraryStamps               |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.stamp.v1.StampLibraryService           |ListUsageLog             |/tokuly.stamp.v1.StampLibraryService/ListUsageLog                      |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.stamp.v1.StampReviewService            |ListReviewQueue          |/tokuly.stamp.v1.StampReviewService/ListReviewQueue                    |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.stamp.v1.StampReviewService            |ApprovePack              |/tokuly.stamp.v1.StampReviewService/ApprovePack                        |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.stamp.v1.StampReviewService            |RejectPack               |/tokuly.stamp.v1.StampReviewService/RejectPack                         |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.stamp.v1.StampReviewService            |SetCreatorTrusted        |/tokuly.stamp.v1.StampReviewService/SetCreatorTrusted                  |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.stamp.v1.StampReviewService            |GetCreatorTrusted        |/tokuly.stamp.v1.StampReviewService/GetCreatorTrusted                  |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.stamp.v1.StampReviewService            |SetPackFeatured          |/tokuly.stamp.v1.StampReviewService/SetPackFeatured                    |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.stamp.v1.StampStoreService             |GetStoreHome             |/tokuly.stamp.v1.StampStoreService/GetStoreHome                        |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.stamp.v1.StampStoreService             |ListStorePacks           |/tokuly.stamp.v1.StampStoreService/ListStorePacks                      |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.stamp.v1.StampStoreService             |SearchPacks              |/tokuly.stamp.v1.StampStoreService/SearchPacks                         |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.stamp.v1.StampStoreService             |ListPopularTags          |/tokuly.stamp.v1.StampStoreService/ListPopularTags                     |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.stamp.v1.StampStoreService             |ListCreatorPacks         |/tokuly.stamp.v1.StampStoreService/ListCreatorPacks                    |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.stamp.v1.StampStoreService             |GetPack                  |/tokuly.stamp.v1.StampStoreService/GetPack                             |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.stamp.v1.StampStoreService             |GetStamp                 |/tokuly.stamp.v1.StampStoreService/GetStamp                            |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.stamp.v1.StampStudioService            |GetCreatorProfile        |/tokuly.stamp.v1.StampStudioService/GetCreatorProfile                  |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.stamp.v1.StampStudioService            |ListMyPacks              |/tokuly.stamp.v1.StampStudioService/ListMyPacks                        |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.stamp.v1.StampStudioService            |CreatePack               |/tokuly.stamp.v1.StampStudioService/CreatePack                         |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.stamp.v1.StampStudioService            |UpdatePack               |/tokuly.stamp.v1.StampStudioService/UpdatePack                         |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.stamp.v1.StampStudioService            |DeletePack               |/tokuly.stamp.v1.StampStudioService/DeletePack                         |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.stamp.v1.StampStudioService            |AddStamps                |/tokuly.stamp.v1.StampStudioService/AddStamps                          |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.stamp.v1.StampStudioService            |UpdateStamp              |/tokuly.stamp.v1.StampStudioService/UpdateStamp                        |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.stamp.v1.StampStudioService            |RemoveStamp              |/tokuly.stamp.v1.StampStudioService/RemoveStamp                        |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.stamp.v1.StampStudioService            |ReorderStamps            |/tokuly.stamp.v1.StampStudioService/ReorderStamps                      |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.stamp.v1.StampStudioService            |SubmitPack               |/tokuly.stamp.v1.StampStudioService/SubmitPack                         |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.stamp.v1.StampStudioService            |UnpublishPack            |/tokuly.stamp.v1.StampStudioService/UnpublishPack                      |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.stamp.v1.StampStudioService            |GetPackStats             |/tokuly.stamp.v1.StampStudioService/GetPackStats                       |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.video.v1.ChannelService                |CreateChannel            |/tokuly.video.v1.ChannelService/CreateChannel                          |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.video.v1.ChannelService                |UpdateChannel            |/tokuly.video.v1.ChannelService/UpdateChannel                          |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.video.v1.ChannelService                |DeleteChannel            |/tokuly.video.v1.ChannelService/DeleteChannel                          |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.video.v1.ChannelService                |ListMyChannels           |/tokuly.video.v1.ChannelService/ListMyChannels                         |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.video.v1.ChannelService                |SetDefaultChannel        |/tokuly.video.v1.ChannelService/SetDefaultChannel                      |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.video.v1.ChannelService                |CheckChannelHandle       |/tokuly.video.v1.ChannelService/CheckChannelHandle                     |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.video.v1.ChannelService                |GetChannel               |/tokuly.video.v1.ChannelService/GetChannel                             |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.video.v1.ChannelService                |GetChannelPage           |/tokuly.video.v1.ChannelService/GetChannelPage                         |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.video.v1.ChannelService                |ListChannelVideos        |/tokuly.video.v1.ChannelService/ListChannelVideos                      |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.video.v1.ChannelService                |Subscribe                |/tokuly.video.v1.ChannelService/Subscribe                              |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.video.v1.ChannelService                |Unsubscribe              |/tokuly.video.v1.ChannelService/Unsubscribe                            |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.video.v1.ChannelService                |ListSubscriptions        |/tokuly.video.v1.ChannelService/ListSubscriptions                      |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.video.v1.ChannelService                |ListSubscribers          |/tokuly.video.v1.ChannelService/ListSubscribers                        |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.video.v1.ChannelService                |ListRecommendedChannels  |/tokuly.video.v1.ChannelService/ListRecommendedChannels                |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.video.v1.PlaybackService               |StartPlayback            |/tokuly.video.v1.PlaybackService/StartPlayback                         |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.video.v1.PlaybackService               |ReportPlayback           |/tokuly.video.v1.PlaybackService/ReportPlayback                        |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.video.v1.PlaybackService               |ListWatchHistory         |/tokuly.video.v1.PlaybackService/ListWatchHistory                      |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.video.v1.PlaybackService               |RemoveWatchHistoryItem   |/tokuly.video.v1.PlaybackService/RemoveWatchHistoryItem                |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.video.v1.PlaybackService               |ClearWatchHistory        |/tokuly.video.v1.PlaybackService/ClearWatchHistory                     |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.video.v1.PlaybackService               |GetWatchHistorySettings  |/tokuly.video.v1.PlaybackService/GetWatchHistorySettings               |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.video.v1.PlaybackService               |SetWatchHistoryPaused    |/tokuly.video.v1.PlaybackService/SetWatchHistoryPaused                 |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.video.v1.PlaylistService               |CreatePlaylist           |/tokuly.video.v1.PlaylistService/CreatePlaylist                        |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.video.v1.PlaylistService               |UpdatePlaylist           |/tokuly.video.v1.PlaylistService/UpdatePlaylist                        |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.video.v1.PlaylistService               |DeletePlaylist           |/tokuly.video.v1.PlaylistService/DeletePlaylist                        |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.video.v1.PlaylistService               |GetPlaylist              |/tokuly.video.v1.PlaylistService/GetPlaylist                           |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.video.v1.PlaylistService               |ListMyPlaylists          |/tokuly.video.v1.PlaylistService/ListMyPlaylists                       |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.video.v1.PlaylistService               |ListChannelPlaylists     |/tokuly.video.v1.PlaylistService/ListChannelPlaylists                  |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.video.v1.PlaylistService               |ListPlaylistItems        |/tokuly.video.v1.PlaylistService/ListPlaylistItems                     |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.video.v1.PlaylistService               |AddPlaylistItem          |/tokuly.video.v1.PlaylistService/AddPlaylistItem                       |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.video.v1.PlaylistService               |RemovePlaylistItem       |/tokuly.video.v1.PlaylistService/RemovePlaylistItem                    |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.video.v1.PlaylistService               |MovePlaylistItem         |/tokuly.video.v1.PlaylistService/MovePlaylistItem                      |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.video.v1.StudioAnalyticsService        |GetChannelAnalytics      |/tokuly.video.v1.StudioAnalyticsService/GetChannelAnalytics            |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.video.v1.StudioAnalyticsService        |GetVideoAnalytics        |/tokuly.video.v1.StudioAnalyticsService/GetVideoAnalytics              |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.video.v1.StudioAnalyticsService        |GetRealtimeAnalytics     |/tokuly.video.v1.StudioAnalyticsService/GetRealtimeAnalytics           |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.video.v1.VideoFeedService              |GetHomeFeed              |/tokuly.video.v1.VideoFeedService/GetHomeFeed                          |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.video.v1.VideoFeedService              |GetSubscriptionsFeed     |/tokuly.video.v1.VideoFeedService/GetSubscriptionsFeed                 |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.video.v1.VideoFeedService              |ListTrending             |/tokuly.video.v1.VideoFeedService/ListTrending                         |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.video.v1.VideoFeedService              |ListRelatedVideos        |/tokuly.video.v1.VideoFeedService/ListRelatedVideos                    |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.video.v1.VideoFeedService              |MarkNotInterested        |/tokuly.video.v1.VideoFeedService/MarkNotInterested                    |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.video.v1.VideoFeedService              |UndoNotInterested        |/tokuly.video.v1.VideoFeedService/UndoNotInterested                    |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.video.v1.VideoService                  |CreateVideo              |/tokuly.video.v1.VideoService/CreateVideo                              |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.video.v1.VideoService                  |UpdateVideo              |/tokuly.video.v1.VideoService/UpdateVideo                              |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.video.v1.VideoService                  |PublishVideo             |/tokuly.video.v1.VideoService/PublishVideo                             |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.video.v1.VideoService                  |UnpublishVideo           |/tokuly.video.v1.VideoService/UnpublishVideo                           |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.video.v1.VideoService                  |DeleteVideo              |/tokuly.video.v1.VideoService/DeleteVideo                              |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.video.v1.VideoService                  |GetVideo                 |/tokuly.video.v1.VideoService/GetVideo                                 |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.video.v1.VideoService                  |BatchGetVideos           |/tokuly.video.v1.VideoService/BatchGetVideos                           |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.video.v1.VideoService                  |ListStudioVideos         |/tokuly.video.v1.VideoService/ListStudioVideos                         |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.video.v1.VideoService                  |RateVideo                |/tokuly.video.v1.VideoService/RateVideo                                |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.video.v1.VideoService                  |SuggestGames             |/tokuly.video.v1.VideoService/SuggestGames                             |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.video.v1.VideoService                  |AddSubtitle              |/tokuly.video.v1.VideoService/AddSubtitle                              |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.video.v1.VideoService                  |UpdateSubtitle           |/tokuly.video.v1.VideoService/UpdateSubtitle                           |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.video.v1.VideoService                  |DeleteSubtitle           |/tokuly.video.v1.VideoService/DeleteSubtitle                           |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.video.v1.VideoService                  |ListSubtitles            |/tokuly.video.v1.VideoService/ListSubtitles                            |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.video.v1.WatchPartyService             |CreateParty              |/tokuly.video.v1.WatchPartyService/CreateParty                         |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.video.v1.WatchPartyService             |PreviewParty             |/tokuly.video.v1.WatchPartyService/PreviewParty                        |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.video.v1.WatchPartyService             |JoinParty                |/tokuly.video.v1.WatchPartyService/JoinParty                           |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.video.v1.WatchPartyService             |GetParty                 |/tokuly.video.v1.WatchPartyService/GetParty                            |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.video.v1.WatchPartyService             |HeartbeatParty           |/tokuly.video.v1.WatchPartyService/HeartbeatParty                      |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.video.v1.WatchPartyService             |LeaveParty               |/tokuly.video.v1.WatchPartyService/LeaveParty                          |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.video.v1.WatchPartyService             |SetPartyPlayback         |/tokuly.video.v1.WatchPartyService/SetPartyPlayback                    |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.video.v1.WatchPartyService             |SetPartyVideo            |/tokuly.video.v1.WatchPartyService/SetPartyVideo                       |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.video.v1.WatchPartyService             |SetPartyMemberRole       |/tokuly.video.v1.WatchPartyService/SetPartyMemberRole                  |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.video.v1.WatchPartyService             |RemovePartyMember        |/tokuly.video.v1.WatchPartyService/RemovePartyMember                   |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.video.v1.WatchPartyService             |UpdateParty              |/tokuly.video.v1.WatchPartyService/UpdateParty                         |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.video.v1.WatchPartyService             |SendPartyMessage         |/tokuly.video.v1.WatchPartyService/SendPartyMessage                    |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.video.v1.WatchPartyService             |InviteToParty            |/tokuly.video.v1.WatchPartyService/InviteToParty                       |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.video.v1.WatchPartyService             |EndParty                 |/tokuly.video.v1.WatchPartyService/EndParty                            |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.wallet.v1.EarningsService              |GetEarningsSummary       |/tokuly.wallet.v1.EarningsService/GetEarningsSummary                   |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.wallet.v1.EarningsService              |RequestPayout            |/tokuly.wallet.v1.EarningsService/RequestPayout                        |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.wallet.v1.EarningsService              |CancelPayoutRequest      |/tokuly.wallet.v1.EarningsService/CancelPayoutRequest                  |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.wallet.v1.EarningsService              |ListPayoutRequests       |/tokuly.wallet.v1.EarningsService/ListPayoutRequests                   |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.wallet.v1.WalletAdminService           |ListPayoutQueue          |/tokuly.wallet.v1.WalletAdminService/ListPayoutQueue                   |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.wallet.v1.WalletAdminService           |GetPayoutRequest         |/tokuly.wallet.v1.WalletAdminService/GetPayoutRequest                  |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.wallet.v1.WalletAdminService           |ApprovePayout            |/tokuly.wallet.v1.WalletAdminService/ApprovePayout                     |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.wallet.v1.WalletAdminService           |RejectPayout             |/tokuly.wallet.v1.WalletAdminService/RejectPayout                      |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.wallet.v1.WalletAdminService           |MarkPayoutPaid           |/tokuly.wallet.v1.WalletAdminService/MarkPayoutPaid                    |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.wallet.v1.WalletAdminService           |GetUserWallet            |/tokuly.wallet.v1.WalletAdminService/GetUserWallet                     |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.wallet.v1.WalletAdminService           |ListUserLedgerEntries    |/tokuly.wallet.v1.WalletAdminService/ListUserLedgerEntries             |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.wallet.v1.WalletAdminService           |AdjustBalance            |/tokuly.wallet.v1.WalletAdminService/AdjustBalance                     |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.wallet.v1.WalletAdminService           |ListAdjustments          |/tokuly.wallet.v1.WalletAdminService/ListAdjustments                   |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.wallet.v1.WalletAdminService           |ListAllCoinPackages      |/tokuly.wallet.v1.WalletAdminService/ListAllCoinPackages               |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.wallet.v1.WalletAdminService           |SaveCoinPackage          |/tokuly.wallet.v1.WalletAdminService/SaveCoinPackage                   |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.wallet.v1.WalletService                |GetBalance               |/tokuly.wallet.v1.WalletService/GetBalance                             |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.wallet.v1.WalletService                |ListLedgerEntries        |/tokuly.wallet.v1.WalletService/ListLedgerEntries                      |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.wallet.v1.WalletService                |ListCoinPackages         |/tokuly.wallet.v1.WalletService/ListCoinPackages                       |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.wallet.v1.WalletService                |StartPurchase            |/tokuly.wallet.v1.WalletService/StartPurchase                          |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.wallet.v1.WalletService                |ConfirmPurchase          |/tokuly.wallet.v1.WalletService/ConfirmPurchase                        |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.wallet.v1.WalletService                |CancelPurchase           |/tokuly.wallet.v1.WalletService/CancelPurchase                         |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.wallet.v1.WalletService                |GetPurchase              |/tokuly.wallet.v1.WalletService/GetPurchase                            |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.wallet.v1.WalletService                |ListPurchases            |/tokuly.wallet.v1.WalletService/ListPurchases                          |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.wallet.v1.WalletService                |GetDailyBonus            |/tokuly.wallet.v1.WalletService/GetDailyBonus                          |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.wallet.v1.WalletService                |ClaimDailyBonus          |/tokuly.wallet.v1.WalletService/ClaimDailyBonus                        |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.wallet.v1.WalletService                |GetSpendingLimit         |/tokuly.wallet.v1.WalletService/GetSpendingLimit                       |unary           ".
          05 FILLER PIC X(161) VALUE "tokuly.wallet.v1.WalletService                |SetSpendingLimit         |/tokuly.wallet.v1.WalletService/SetSpendingLimit                       |unary           ".
       01 TOKULY-RPC-TABLE REDEFINES TOKULY-RPC-RAW.
          05 TOKULY-RPC-ENTRY OCCURS 1156 TIMES
             INDEXED BY TOKULY-RPC-IDX.
             10 TOKULY-ROW-SERVICE  PIC X(46).
             10 FILLER              PIC X(1).
             10 TOKULY-ROW-METHOD   PIC X(25).
             10 FILLER              PIC X(1).
             10 TOKULY-ROW-PATH     PIC X(71).
             10 FILLER              PIC X(1).
             10 TOKULY-ROW-KIND     PIC X(16).
