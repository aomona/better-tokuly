# Generated from sdk/catalog/rpcs.json — DO NOT EDIT BY HAND.
# Regenerate with: python3 tools/generate-nix.py
# descriptorSha256: 42e2621cf38ffe1ee17df22abe130112efcfddefbd931aa94551f751dbf63f5d
{
  descriptorSha256 = "42e2621cf38ffe1ee17df22abe130112efcfddefbd931aa94551f751dbf63f5d";
  serviceCount = 123;
  methodCount = 1156;
  services = {
  "tokuly.admin.v1.AnnouncementService" = {
    domain = "admin";
    version = "v1";
    methods = {
      "CreateAnnouncement" = {
        camelName = "createAnnouncement";
        fullName = "tokuly.admin.v1.AnnouncementService/CreateAnnouncement";
        path = "/tokuly.admin.v1.AnnouncementService/CreateAnnouncement";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.admin.v1.CreateAnnouncementRequest";
        responseType = "tokuly.admin.v1.CreateAnnouncementResponse";
        deprecated = false;
      };
      "DeleteAnnouncement" = {
        camelName = "deleteAnnouncement";
        fullName = "tokuly.admin.v1.AnnouncementService/DeleteAnnouncement";
        path = "/tokuly.admin.v1.AnnouncementService/DeleteAnnouncement";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.admin.v1.DeleteAnnouncementRequest";
        responseType = "tokuly.admin.v1.DeleteAnnouncementResponse";
        deprecated = false;
      };
      "GetAnnouncement" = {
        camelName = "getAnnouncement";
        fullName = "tokuly.admin.v1.AnnouncementService/GetAnnouncement";
        path = "/tokuly.admin.v1.AnnouncementService/GetAnnouncement";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.admin.v1.GetAnnouncementRequest";
        responseType = "tokuly.admin.v1.GetAnnouncementResponse";
        deprecated = false;
      };
      "GetManagedAnnouncement" = {
        camelName = "getManagedAnnouncement";
        fullName = "tokuly.admin.v1.AnnouncementService/GetManagedAnnouncement";
        path = "/tokuly.admin.v1.AnnouncementService/GetManagedAnnouncement";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.admin.v1.GetManagedAnnouncementRequest";
        responseType = "tokuly.admin.v1.GetManagedAnnouncementResponse";
        deprecated = false;
      };
      "ListAnnouncements" = {
        camelName = "listAnnouncements";
        fullName = "tokuly.admin.v1.AnnouncementService/ListAnnouncements";
        path = "/tokuly.admin.v1.AnnouncementService/ListAnnouncements";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.admin.v1.ListAnnouncementsRequest";
        responseType = "tokuly.admin.v1.ListAnnouncementsResponse";
        deprecated = false;
      };
      "ListManagedAnnouncements" = {
        camelName = "listManagedAnnouncements";
        fullName = "tokuly.admin.v1.AnnouncementService/ListManagedAnnouncements";
        path = "/tokuly.admin.v1.AnnouncementService/ListManagedAnnouncements";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.admin.v1.ListManagedAnnouncementsRequest";
        responseType = "tokuly.admin.v1.ListManagedAnnouncementsResponse";
        deprecated = false;
      };
      "PublishAnnouncement" = {
        camelName = "publishAnnouncement";
        fullName = "tokuly.admin.v1.AnnouncementService/PublishAnnouncement";
        path = "/tokuly.admin.v1.AnnouncementService/PublishAnnouncement";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.admin.v1.PublishAnnouncementRequest";
        responseType = "tokuly.admin.v1.PublishAnnouncementResponse";
        deprecated = false;
      };
      "UnpublishAnnouncement" = {
        camelName = "unpublishAnnouncement";
        fullName = "tokuly.admin.v1.AnnouncementService/UnpublishAnnouncement";
        path = "/tokuly.admin.v1.AnnouncementService/UnpublishAnnouncement";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.admin.v1.UnpublishAnnouncementRequest";
        responseType = "tokuly.admin.v1.UnpublishAnnouncementResponse";
        deprecated = false;
      };
      "UpdateAnnouncement" = {
        camelName = "updateAnnouncement";
        fullName = "tokuly.admin.v1.AnnouncementService/UpdateAnnouncement";
        path = "/tokuly.admin.v1.AnnouncementService/UpdateAnnouncement";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.admin.v1.UpdateAnnouncementRequest";
        responseType = "tokuly.admin.v1.UpdateAnnouncementResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.admin.v1.FeatureFlagService" = {
    domain = "admin";
    version = "v1";
    methods = {
      "CreateFlag" = {
        camelName = "createFlag";
        fullName = "tokuly.admin.v1.FeatureFlagService/CreateFlag";
        path = "/tokuly.admin.v1.FeatureFlagService/CreateFlag";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.admin.v1.CreateFlagRequest";
        responseType = "tokuly.admin.v1.CreateFlagResponse";
        deprecated = false;
      };
      "DeleteFlag" = {
        camelName = "deleteFlag";
        fullName = "tokuly.admin.v1.FeatureFlagService/DeleteFlag";
        path = "/tokuly.admin.v1.FeatureFlagService/DeleteFlag";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.admin.v1.DeleteFlagRequest";
        responseType = "tokuly.admin.v1.DeleteFlagResponse";
        deprecated = false;
      };
      "EvaluateFlags" = {
        camelName = "evaluateFlags";
        fullName = "tokuly.admin.v1.FeatureFlagService/EvaluateFlags";
        path = "/tokuly.admin.v1.FeatureFlagService/EvaluateFlags";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.admin.v1.EvaluateFlagsRequest";
        responseType = "tokuly.admin.v1.EvaluateFlagsResponse";
        deprecated = false;
      };
      "ListFlags" = {
        camelName = "listFlags";
        fullName = "tokuly.admin.v1.FeatureFlagService/ListFlags";
        path = "/tokuly.admin.v1.FeatureFlagService/ListFlags";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.admin.v1.ListFlagsRequest";
        responseType = "tokuly.admin.v1.ListFlagsResponse";
        deprecated = false;
      };
      "UpdateFlag" = {
        camelName = "updateFlag";
        fullName = "tokuly.admin.v1.FeatureFlagService/UpdateFlag";
        path = "/tokuly.admin.v1.FeatureFlagService/UpdateFlag";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.admin.v1.UpdateFlagRequest";
        responseType = "tokuly.admin.v1.UpdateFlagResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.admin.v1.ModerationService" = {
    domain = "admin";
    version = "v1";
    methods = {
      "AddCaseNote" = {
        camelName = "addCaseNote";
        fullName = "tokuly.admin.v1.ModerationService/AddCaseNote";
        path = "/tokuly.admin.v1.ModerationService/AddCaseNote";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.admin.v1.AddCaseNoteRequest";
        responseType = "tokuly.admin.v1.AddCaseNoteResponse";
        deprecated = false;
      };
      "AssignCase" = {
        camelName = "assignCase";
        fullName = "tokuly.admin.v1.ModerationService/AssignCase";
        path = "/tokuly.admin.v1.ModerationService/AssignCase";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.admin.v1.AssignCaseRequest";
        responseType = "tokuly.admin.v1.AssignCaseResponse";
        deprecated = false;
      };
      "GetCase" = {
        camelName = "getCase";
        fullName = "tokuly.admin.v1.ModerationService/GetCase";
        path = "/tokuly.admin.v1.ModerationService/GetCase";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.admin.v1.GetCaseRequest";
        responseType = "tokuly.admin.v1.GetCaseResponse";
        deprecated = false;
      };
      "GetReportedProfile" = {
        camelName = "getReportedProfile";
        fullName = "tokuly.admin.v1.ModerationService/GetReportedProfile";
        path = "/tokuly.admin.v1.ModerationService/GetReportedProfile";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.admin.v1.GetReportedProfileRequest";
        responseType = "tokuly.admin.v1.GetReportedProfileResponse";
        deprecated = false;
      };
      "ListCaseReports" = {
        camelName = "listCaseReports";
        fullName = "tokuly.admin.v1.ModerationService/ListCaseReports";
        path = "/tokuly.admin.v1.ModerationService/ListCaseReports";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.admin.v1.ListCaseReportsRequest";
        responseType = "tokuly.admin.v1.ListCaseReportsResponse";
        deprecated = false;
      };
      "ListCases" = {
        camelName = "listCases";
        fullName = "tokuly.admin.v1.ModerationService/ListCases";
        path = "/tokuly.admin.v1.ModerationService/ListCases";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.admin.v1.ListCasesRequest";
        responseType = "tokuly.admin.v1.ListCasesResponse";
        deprecated = false;
      };
      "ListModerationActions" = {
        camelName = "listModerationActions";
        fullName = "tokuly.admin.v1.ModerationService/ListModerationActions";
        path = "/tokuly.admin.v1.ModerationService/ListModerationActions";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.admin.v1.ListModerationActionsRequest";
        responseType = "tokuly.admin.v1.ListModerationActionsResponse";
        deprecated = false;
      };
      "ReopenCase" = {
        camelName = "reopenCase";
        fullName = "tokuly.admin.v1.ModerationService/ReopenCase";
        path = "/tokuly.admin.v1.ModerationService/ReopenCase";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.admin.v1.ReopenCaseRequest";
        responseType = "tokuly.admin.v1.ReopenCaseResponse";
        deprecated = false;
      };
      "ResolveCase" = {
        camelName = "resolveCase";
        fullName = "tokuly.admin.v1.ModerationService/ResolveCase";
        path = "/tokuly.admin.v1.ModerationService/ResolveCase";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.admin.v1.ResolveCaseRequest";
        responseType = "tokuly.admin.v1.ResolveCaseResponse";
        deprecated = false;
      };
      "TakedownContent" = {
        camelName = "takedownContent";
        fullName = "tokuly.admin.v1.ModerationService/TakedownContent";
        path = "/tokuly.admin.v1.ModerationService/TakedownContent";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.admin.v1.TakedownContentRequest";
        responseType = "tokuly.admin.v1.TakedownContentResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.admin.v1.ServerSettingsService" = {
    domain = "admin";
    version = "v1";
    methods = {
      "ExportServerSettings" = {
        camelName = "exportServerSettings";
        fullName = "tokuly.admin.v1.ServerSettingsService/ExportServerSettings";
        path = "/tokuly.admin.v1.ServerSettingsService/ExportServerSettings";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.admin.v1.ExportServerSettingsRequest";
        responseType = "tokuly.admin.v1.ExportServerSettingsResponse";
        deprecated = false;
      };
      "ListServerSettingChanges" = {
        camelName = "listServerSettingChanges";
        fullName = "tokuly.admin.v1.ServerSettingsService/ListServerSettingChanges";
        path = "/tokuly.admin.v1.ServerSettingsService/ListServerSettingChanges";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.admin.v1.ListServerSettingChangesRequest";
        responseType = "tokuly.admin.v1.ListServerSettingChangesResponse";
        deprecated = false;
      };
      "ListServerSettings" = {
        camelName = "listServerSettings";
        fullName = "tokuly.admin.v1.ServerSettingsService/ListServerSettings";
        path = "/tokuly.admin.v1.ServerSettingsService/ListServerSettings";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.admin.v1.ListServerSettingsRequest";
        responseType = "tokuly.admin.v1.ListServerSettingsResponse";
        deprecated = false;
      };
      "UpdateServerSetting" = {
        camelName = "updateServerSetting";
        fullName = "tokuly.admin.v1.ServerSettingsService/UpdateServerSetting";
        path = "/tokuly.admin.v1.ServerSettingsService/UpdateServerSetting";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.admin.v1.UpdateServerSettingRequest";
        responseType = "tokuly.admin.v1.UpdateServerSettingResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.admin.v1.SystemService" = {
    domain = "admin";
    version = "v1";
    methods = {
      "GetServerStats" = {
        camelName = "getServerStats";
        fullName = "tokuly.admin.v1.SystemService/GetServerStats";
        path = "/tokuly.admin.v1.SystemService/GetServerStats";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.admin.v1.GetServerStatsRequest";
        responseType = "tokuly.admin.v1.GetServerStatsResponse";
        deprecated = false;
      };
      "ListAuditLog" = {
        camelName = "listAuditLog";
        fullName = "tokuly.admin.v1.SystemService/ListAuditLog";
        path = "/tokuly.admin.v1.SystemService/ListAuditLog";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.admin.v1.ListAuditLogRequest";
        responseType = "tokuly.admin.v1.ListAuditLogResponse";
        deprecated = false;
      };
      "ListDeadLetters" = {
        camelName = "listDeadLetters";
        fullName = "tokuly.admin.v1.SystemService/ListDeadLetters";
        path = "/tokuly.admin.v1.SystemService/ListDeadLetters";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.admin.v1.ListDeadLettersRequest";
        responseType = "tokuly.admin.v1.ListDeadLettersResponse";
        deprecated = false;
      };
      "RedriveDeadLetters" = {
        camelName = "redriveDeadLetters";
        fullName = "tokuly.admin.v1.SystemService/RedriveDeadLetters";
        path = "/tokuly.admin.v1.SystemService/RedriveDeadLetters";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.admin.v1.RedriveDeadLettersRequest";
        responseType = "tokuly.admin.v1.RedriveDeadLettersResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.admin.v1.UserAdminService" = {
    domain = "admin";
    version = "v1";
    methods = {
      "GetUser" = {
        camelName = "getUser";
        fullName = "tokuly.admin.v1.UserAdminService/GetUser";
        path = "/tokuly.admin.v1.UserAdminService/GetUser";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.admin.v1.GetUserRequest";
        responseType = "tokuly.admin.v1.GetUserResponse";
        deprecated = false;
      };
      "RevokeUserSessions" = {
        camelName = "revokeUserSessions";
        fullName = "tokuly.admin.v1.UserAdminService/RevokeUserSessions";
        path = "/tokuly.admin.v1.UserAdminService/RevokeUserSessions";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.admin.v1.RevokeUserSessionsRequest";
        responseType = "tokuly.admin.v1.RevokeUserSessionsResponse";
        deprecated = false;
      };
      "SearchUsers" = {
        camelName = "searchUsers";
        fullName = "tokuly.admin.v1.UserAdminService/SearchUsers";
        path = "/tokuly.admin.v1.UserAdminService/SearchUsers";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.admin.v1.SearchUsersRequest";
        responseType = "tokuly.admin.v1.SearchUsersResponse";
        deprecated = false;
      };
      "SetUserRoles" = {
        camelName = "setUserRoles";
        fullName = "tokuly.admin.v1.UserAdminService/SetUserRoles";
        path = "/tokuly.admin.v1.UserAdminService/SetUserRoles";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.admin.v1.SetUserRolesRequest";
        responseType = "tokuly.admin.v1.SetUserRolesResponse";
        deprecated = false;
      };
      "SetUserVerified" = {
        camelName = "setUserVerified";
        fullName = "tokuly.admin.v1.UserAdminService/SetUserVerified";
        path = "/tokuly.admin.v1.UserAdminService/SetUserVerified";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.admin.v1.SetUserVerifiedRequest";
        responseType = "tokuly.admin.v1.SetUserVerifiedResponse";
        deprecated = false;
      };
      "SuspendUser" = {
        camelName = "suspendUser";
        fullName = "tokuly.admin.v1.UserAdminService/SuspendUser";
        path = "/tokuly.admin.v1.UserAdminService/SuspendUser";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.admin.v1.SuspendUserRequest";
        responseType = "tokuly.admin.v1.SuspendUserResponse";
        deprecated = false;
      };
      "UnsuspendUser" = {
        camelName = "unsuspendUser";
        fullName = "tokuly.admin.v1.UserAdminService/UnsuspendUser";
        path = "/tokuly.admin.v1.UserAdminService/UnsuspendUser";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.admin.v1.UnsuspendUserRequest";
        responseType = "tokuly.admin.v1.UnsuspendUserResponse";
        deprecated = false;
      };
      "WarnUser" = {
        camelName = "warnUser";
        fullName = "tokuly.admin.v1.UserAdminService/WarnUser";
        path = "/tokuly.admin.v1.UserAdminService/WarnUser";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.admin.v1.WarnUserRequest";
        responseType = "tokuly.admin.v1.WarnUserResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.ask.v1.AskModerationService" = {
    domain = "ask";
    version = "v1";
    methods = {
      "AddPollQuestion" = {
        camelName = "addPollQuestion";
        fullName = "tokuly.ask.v1.AskModerationService/AddPollQuestion";
        path = "/tokuly.ask.v1.AskModerationService/AddPollQuestion";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.ask.v1.AddPollQuestionRequest";
        responseType = "tokuly.ask.v1.AddPollQuestionResponse";
        deprecated = false;
      };
      "InspectFlame" = {
        camelName = "inspectFlame";
        fullName = "tokuly.ask.v1.AskModerationService/InspectFlame";
        path = "/tokuly.ask.v1.AskModerationService/InspectFlame";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.ask.v1.InspectFlameRequest";
        responseType = "tokuly.ask.v1.InspectFlameResponse";
        deprecated = false;
      };
      "InspectPromptResponse" = {
        camelName = "inspectPromptResponse";
        fullName = "tokuly.ask.v1.AskModerationService/InspectPromptResponse";
        path = "/tokuly.ask.v1.AskModerationService/InspectPromptResponse";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.ask.v1.InspectPromptResponseRequest";
        responseType = "tokuly.ask.v1.InspectPromptResponseResponse";
        deprecated = false;
      };
      "InspectQuestion" = {
        camelName = "inspectQuestion";
        fullName = "tokuly.ask.v1.AskModerationService/InspectQuestion";
        path = "/tokuly.ask.v1.AskModerationService/InspectQuestion";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.ask.v1.InspectQuestionRequest";
        responseType = "tokuly.ask.v1.InspectQuestionResponse";
        deprecated = false;
      };
      "ListPollQuestions" = {
        camelName = "listPollQuestions";
        fullName = "tokuly.ask.v1.AskModerationService/ListPollQuestions";
        path = "/tokuly.ask.v1.AskModerationService/ListPollQuestions";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.ask.v1.ListPollQuestionsRequest";
        responseType = "tokuly.ask.v1.ListPollQuestionsResponse";
        deprecated = false;
      };
      "SetPollQuestionEnabled" = {
        camelName = "setPollQuestionEnabled";
        fullName = "tokuly.ask.v1.AskModerationService/SetPollQuestionEnabled";
        path = "/tokuly.ask.v1.AskModerationService/SetPollQuestionEnabled";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.ask.v1.SetPollQuestionEnabledRequest";
        responseType = "tokuly.ask.v1.SetPollQuestionEnabledResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.ask.v1.ComplimentService" = {
    domain = "ask";
    version = "v1";
    methods = {
      "BuyHint" = {
        camelName = "buyHint";
        fullName = "tokuly.ask.v1.ComplimentService/BuyHint";
        path = "/tokuly.ask.v1.ComplimentService/BuyHint";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.ask.v1.BuyHintRequest";
        responseType = "tokuly.ask.v1.BuyHintResponse";
        deprecated = false;
      };
      "GetFlameSummary" = {
        camelName = "getFlameSummary";
        fullName = "tokuly.ask.v1.ComplimentService/GetFlameSummary";
        path = "/tokuly.ask.v1.ComplimentService/GetFlameSummary";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.ask.v1.GetFlameSummaryRequest";
        responseType = "tokuly.ask.v1.GetFlameSummaryResponse";
        deprecated = false;
      };
      "GetRound" = {
        camelName = "getRound";
        fullName = "tokuly.ask.v1.ComplimentService/GetRound";
        path = "/tokuly.ask.v1.ComplimentService/GetRound";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.ask.v1.GetRoundRequest";
        responseType = "tokuly.ask.v1.GetRoundResponse";
        deprecated = false;
      };
      "GetTopFlames" = {
        camelName = "getTopFlames";
        fullName = "tokuly.ask.v1.ComplimentService/GetTopFlames";
        path = "/tokuly.ask.v1.ComplimentService/GetTopFlames";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.ask.v1.GetTopFlamesRequest";
        responseType = "tokuly.ask.v1.GetTopFlamesResponse";
        deprecated = false;
      };
      "ListFlames" = {
        camelName = "listFlames";
        fullName = "tokuly.ask.v1.ComplimentService/ListFlames";
        path = "/tokuly.ask.v1.ComplimentService/ListFlames";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.ask.v1.ListFlamesRequest";
        responseType = "tokuly.ask.v1.ListFlamesResponse";
        deprecated = false;
      };
      "MarkFlamesSeen" = {
        camelName = "markFlamesSeen";
        fullName = "tokuly.ask.v1.ComplimentService/MarkFlamesSeen";
        path = "/tokuly.ask.v1.ComplimentService/MarkFlamesSeen";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.ask.v1.MarkFlamesSeenRequest";
        responseType = "tokuly.ask.v1.MarkFlamesSeenResponse";
        deprecated = false;
      };
      "ShufflePoll" = {
        camelName = "shufflePoll";
        fullName = "tokuly.ask.v1.ComplimentService/ShufflePoll";
        path = "/tokuly.ask.v1.ComplimentService/ShufflePoll";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.ask.v1.ShufflePollRequest";
        responseType = "tokuly.ask.v1.ShufflePollResponse";
        deprecated = false;
      };
      "SkipPoll" = {
        camelName = "skipPoll";
        fullName = "tokuly.ask.v1.ComplimentService/SkipPoll";
        path = "/tokuly.ask.v1.ComplimentService/SkipPoll";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.ask.v1.SkipPollRequest";
        responseType = "tokuly.ask.v1.SkipPollResponse";
        deprecated = false;
      };
      "Vote" = {
        camelName = "vote";
        fullName = "tokuly.ask.v1.ComplimentService/Vote";
        path = "/tokuly.ask.v1.ComplimentService/Vote";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.ask.v1.VoteRequest";
        responseType = "tokuly.ask.v1.VoteResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.ask.v1.PromptService" = {
    domain = "ask";
    version = "v1";
    methods = {
      "ClosePrompt" = {
        camelName = "closePrompt";
        fullName = "tokuly.ask.v1.PromptService/ClosePrompt";
        path = "/tokuly.ask.v1.PromptService/ClosePrompt";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.ask.v1.ClosePromptRequest";
        responseType = "tokuly.ask.v1.ClosePromptResponse";
        deprecated = false;
      };
      "CreatePrompt" = {
        camelName = "createPrompt";
        fullName = "tokuly.ask.v1.PromptService/CreatePrompt";
        path = "/tokuly.ask.v1.PromptService/CreatePrompt";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.ask.v1.CreatePromptRequest";
        responseType = "tokuly.ask.v1.CreatePromptResponse";
        deprecated = false;
      };
      "DeletePrompt" = {
        camelName = "deletePrompt";
        fullName = "tokuly.ask.v1.PromptService/DeletePrompt";
        path = "/tokuly.ask.v1.PromptService/DeletePrompt";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.ask.v1.DeletePromptRequest";
        responseType = "tokuly.ask.v1.DeletePromptResponse";
        deprecated = false;
      };
      "DeleteResponse" = {
        camelName = "deleteResponse";
        fullName = "tokuly.ask.v1.PromptService/DeleteResponse";
        path = "/tokuly.ask.v1.PromptService/DeleteResponse";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.ask.v1.DeleteResponseRequest";
        responseType = "tokuly.ask.v1.DeleteResponseResponse";
        deprecated = false;
      };
      "GetPrompt" = {
        camelName = "getPrompt";
        fullName = "tokuly.ask.v1.PromptService/GetPrompt";
        path = "/tokuly.ask.v1.PromptService/GetPrompt";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.ask.v1.GetPromptRequest";
        responseType = "tokuly.ask.v1.GetPromptResponse";
        deprecated = false;
      };
      "ListFriendPrompts" = {
        camelName = "listFriendPrompts";
        fullName = "tokuly.ask.v1.PromptService/ListFriendPrompts";
        path = "/tokuly.ask.v1.PromptService/ListFriendPrompts";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.ask.v1.ListFriendPromptsRequest";
        responseType = "tokuly.ask.v1.ListFriendPromptsResponse";
        deprecated = false;
      };
      "ListPromptResponses" = {
        camelName = "listPromptResponses";
        fullName = "tokuly.ask.v1.PromptService/ListPromptResponses";
        path = "/tokuly.ask.v1.PromptService/ListPromptResponses";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.ask.v1.ListPromptResponsesRequest";
        responseType = "tokuly.ask.v1.ListPromptResponsesResponse";
        deprecated = false;
      };
      "ListPrompts" = {
        camelName = "listPrompts";
        fullName = "tokuly.ask.v1.PromptService/ListPrompts";
        path = "/tokuly.ask.v1.PromptService/ListPrompts";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.ask.v1.ListPromptsRequest";
        responseType = "tokuly.ask.v1.ListPromptsResponse";
        deprecated = false;
      };
      "ListPublishedResponses" = {
        camelName = "listPublishedResponses";
        fullName = "tokuly.ask.v1.PromptService/ListPublishedResponses";
        path = "/tokuly.ask.v1.PromptService/ListPublishedResponses";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.ask.v1.ListPublishedResponsesRequest";
        responseType = "tokuly.ask.v1.ListPublishedResponsesResponse";
        deprecated = false;
      };
      "ReleaseResponse" = {
        camelName = "releaseResponse";
        fullName = "tokuly.ask.v1.PromptService/ReleaseResponse";
        path = "/tokuly.ask.v1.PromptService/ReleaseResponse";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.ask.v1.ReleaseResponseRequest";
        responseType = "tokuly.ask.v1.ReleaseResponseResponse";
        deprecated = false;
      };
      "RespondToPrompt" = {
        camelName = "respondToPrompt";
        fullName = "tokuly.ask.v1.PromptService/RespondToPrompt";
        path = "/tokuly.ask.v1.PromptService/RespondToPrompt";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.ask.v1.RespondToPromptRequest";
        responseType = "tokuly.ask.v1.RespondToPromptResponse";
        deprecated = false;
      };
      "SetResponsePublished" = {
        camelName = "setResponsePublished";
        fullName = "tokuly.ask.v1.PromptService/SetResponsePublished";
        path = "/tokuly.ask.v1.PromptService/SetResponsePublished";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.ask.v1.SetResponsePublishedRequest";
        responseType = "tokuly.ask.v1.SetResponsePublishedResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.ask.v1.QuestionBoxService" = {
    domain = "ask";
    version = "v1";
    methods = {
      "AnswerQuestion" = {
        camelName = "answerQuestion";
        fullName = "tokuly.ask.v1.QuestionBoxService/AnswerQuestion";
        path = "/tokuly.ask.v1.QuestionBoxService/AnswerQuestion";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.ask.v1.AnswerQuestionRequest";
        responseType = "tokuly.ask.v1.AnswerQuestionResponse";
        deprecated = false;
      };
      "AskQuestion" = {
        camelName = "askQuestion";
        fullName = "tokuly.ask.v1.QuestionBoxService/AskQuestion";
        path = "/tokuly.ask.v1.QuestionBoxService/AskQuestion";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.ask.v1.AskQuestionRequest";
        responseType = "tokuly.ask.v1.AskQuestionResponse";
        deprecated = false;
      };
      "BlockSender" = {
        camelName = "blockSender";
        fullName = "tokuly.ask.v1.QuestionBoxService/BlockSender";
        path = "/tokuly.ask.v1.QuestionBoxService/BlockSender";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.ask.v1.BlockSenderRequest";
        responseType = "tokuly.ask.v1.BlockSenderResponse";
        deprecated = false;
      };
      "DeleteAnswer" = {
        camelName = "deleteAnswer";
        fullName = "tokuly.ask.v1.QuestionBoxService/DeleteAnswer";
        path = "/tokuly.ask.v1.QuestionBoxService/DeleteAnswer";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.ask.v1.DeleteAnswerRequest";
        responseType = "tokuly.ask.v1.DeleteAnswerResponse";
        deprecated = false;
      };
      "DeleteQuestion" = {
        camelName = "deleteQuestion";
        fullName = "tokuly.ask.v1.QuestionBoxService/DeleteQuestion";
        path = "/tokuly.ask.v1.QuestionBoxService/DeleteQuestion";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.ask.v1.DeleteQuestionRequest";
        responseType = "tokuly.ask.v1.DeleteQuestionResponse";
        deprecated = false;
      };
      "GetBox" = {
        camelName = "getBox";
        fullName = "tokuly.ask.v1.QuestionBoxService/GetBox";
        path = "/tokuly.ask.v1.QuestionBoxService/GetBox";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.ask.v1.GetBoxRequest";
        responseType = "tokuly.ask.v1.GetBoxResponse";
        deprecated = false;
      };
      "GetInboxCounts" = {
        camelName = "getInboxCounts";
        fullName = "tokuly.ask.v1.QuestionBoxService/GetInboxCounts";
        path = "/tokuly.ask.v1.QuestionBoxService/GetInboxCounts";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.ask.v1.GetInboxCountsRequest";
        responseType = "tokuly.ask.v1.GetInboxCountsResponse";
        deprecated = false;
      };
      "GetQuestion" = {
        camelName = "getQuestion";
        fullName = "tokuly.ask.v1.QuestionBoxService/GetQuestion";
        path = "/tokuly.ask.v1.QuestionBoxService/GetQuestion";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.ask.v1.GetQuestionRequest";
        responseType = "tokuly.ask.v1.GetQuestionResponse";
        deprecated = false;
      };
      "GetSettings" = {
        camelName = "getSettings";
        fullName = "tokuly.ask.v1.QuestionBoxService/GetSettings";
        path = "/tokuly.ask.v1.QuestionBoxService/GetSettings";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.ask.v1.GetSettingsRequest";
        responseType = "tokuly.ask.v1.GetSettingsResponse";
        deprecated = false;
      };
      "ListAnswers" = {
        camelName = "listAnswers";
        fullName = "tokuly.ask.v1.QuestionBoxService/ListAnswers";
        path = "/tokuly.ask.v1.QuestionBoxService/ListAnswers";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.ask.v1.ListAnswersRequest";
        responseType = "tokuly.ask.v1.ListAnswersResponse";
        deprecated = false;
      };
      "ListAskedQuestions" = {
        camelName = "listAskedQuestions";
        fullName = "tokuly.ask.v1.QuestionBoxService/ListAskedQuestions";
        path = "/tokuly.ask.v1.QuestionBoxService/ListAskedQuestions";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.ask.v1.ListAskedQuestionsRequest";
        responseType = "tokuly.ask.v1.ListAskedQuestionsResponse";
        deprecated = false;
      };
      "ListInbox" = {
        camelName = "listInbox";
        fullName = "tokuly.ask.v1.QuestionBoxService/ListInbox";
        path = "/tokuly.ask.v1.QuestionBoxService/ListInbox";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.ask.v1.ListInboxRequest";
        responseType = "tokuly.ask.v1.ListInboxResponse";
        deprecated = false;
      };
      "ListSenderBlocks" = {
        camelName = "listSenderBlocks";
        fullName = "tokuly.ask.v1.QuestionBoxService/ListSenderBlocks";
        path = "/tokuly.ask.v1.QuestionBoxService/ListSenderBlocks";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.ask.v1.ListSenderBlocksRequest";
        responseType = "tokuly.ask.v1.ListSenderBlocksResponse";
        deprecated = false;
      };
      "MarkQuestionsRead" = {
        camelName = "markQuestionsRead";
        fullName = "tokuly.ask.v1.QuestionBoxService/MarkQuestionsRead";
        path = "/tokuly.ask.v1.QuestionBoxService/MarkQuestionsRead";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.ask.v1.MarkQuestionsReadRequest";
        responseType = "tokuly.ask.v1.MarkQuestionsReadResponse";
        deprecated = false;
      };
      "MoveQuestion" = {
        camelName = "moveQuestion";
        fullName = "tokuly.ask.v1.QuestionBoxService/MoveQuestion";
        path = "/tokuly.ask.v1.QuestionBoxService/MoveQuestion";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.ask.v1.MoveQuestionRequest";
        responseType = "tokuly.ask.v1.MoveQuestionResponse";
        deprecated = false;
      };
      "UnblockSender" = {
        camelName = "unblockSender";
        fullName = "tokuly.ask.v1.QuestionBoxService/UnblockSender";
        path = "/tokuly.ask.v1.QuestionBoxService/UnblockSender";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.ask.v1.UnblockSenderRequest";
        responseType = "tokuly.ask.v1.UnblockSenderResponse";
        deprecated = false;
      };
      "UpdateAnswer" = {
        camelName = "updateAnswer";
        fullName = "tokuly.ask.v1.QuestionBoxService/UpdateAnswer";
        path = "/tokuly.ask.v1.QuestionBoxService/UpdateAnswer";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.ask.v1.UpdateAnswerRequest";
        responseType = "tokuly.ask.v1.UpdateAnswerResponse";
        deprecated = false;
      };
      "UpdateSettings" = {
        camelName = "updateSettings";
        fullName = "tokuly.ask.v1.QuestionBoxService/UpdateSettings";
        path = "/tokuly.ask.v1.QuestionBoxService/UpdateSettings";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.ask.v1.UpdateSettingsRequest";
        responseType = "tokuly.ask.v1.UpdateSettingsResponse";
        deprecated = false;
      };
      "WithdrawQuestion" = {
        camelName = "withdrawQuestion";
        fullName = "tokuly.ask.v1.QuestionBoxService/WithdrawQuestion";
        path = "/tokuly.ask.v1.QuestionBoxService/WithdrawQuestion";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.ask.v1.WithdrawQuestionRequest";
        responseType = "tokuly.ask.v1.WithdrawQuestionResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.chat.v1.AssistAdminService" = {
    domain = "chat";
    version = "v1";
    methods = {
      "GetAssistInstance" = {
        camelName = "getAssistInstance";
        fullName = "tokuly.chat.v1.AssistAdminService/GetAssistInstance";
        path = "/tokuly.chat.v1.AssistAdminService/GetAssistInstance";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.chat.v1.GetAssistInstanceRequest";
        responseType = "tokuly.chat.v1.GetAssistInstanceResponse";
        deprecated = false;
      };
      "SetDefaultAssistProvider" = {
        camelName = "setDefaultAssistProvider";
        fullName = "tokuly.chat.v1.AssistAdminService/SetDefaultAssistProvider";
        path = "/tokuly.chat.v1.AssistAdminService/SetDefaultAssistProvider";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.chat.v1.SetDefaultAssistProviderRequest";
        responseType = "tokuly.chat.v1.SetDefaultAssistProviderResponse";
        deprecated = false;
      };
      "UpdateAssistProvider" = {
        camelName = "updateAssistProvider";
        fullName = "tokuly.chat.v1.AssistAdminService/UpdateAssistProvider";
        path = "/tokuly.chat.v1.AssistAdminService/UpdateAssistProvider";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.chat.v1.UpdateAssistProviderRequest";
        responseType = "tokuly.chat.v1.UpdateAssistProviderResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.chat.v1.AssistService" = {
    domain = "chat";
    version = "v1";
    methods = {
      "ChooseAssistProvider" = {
        camelName = "chooseAssistProvider";
        fullName = "tokuly.chat.v1.AssistService/ChooseAssistProvider";
        path = "/tokuly.chat.v1.AssistService/ChooseAssistProvider";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.chat.v1.ChooseAssistProviderRequest";
        responseType = "tokuly.chat.v1.ChooseAssistProviderResponse";
        deprecated = false;
      };
      "GetAssistSettings" = {
        camelName = "getAssistSettings";
        fullName = "tokuly.chat.v1.AssistService/GetAssistSettings";
        path = "/tokuly.chat.v1.AssistService/GetAssistSettings";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.chat.v1.GetAssistSettingsRequest";
        responseType = "tokuly.chat.v1.GetAssistSettingsResponse";
        deprecated = false;
      };
      "OpenBotConversation" = {
        camelName = "openBotConversation";
        fullName = "tokuly.chat.v1.AssistService/OpenBotConversation";
        path = "/tokuly.chat.v1.AssistService/OpenBotConversation";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.chat.v1.OpenBotConversationRequest";
        responseType = "tokuly.chat.v1.OpenBotConversationResponse";
        deprecated = false;
      };
      "RemoveOwnApiKey" = {
        camelName = "removeOwnApiKey";
        fullName = "tokuly.chat.v1.AssistService/RemoveOwnApiKey";
        path = "/tokuly.chat.v1.AssistService/RemoveOwnApiKey";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.chat.v1.RemoveOwnApiKeyRequest";
        responseType = "tokuly.chat.v1.RemoveOwnApiKeyResponse";
        deprecated = false;
      };
      "RewriteDraft" = {
        camelName = "rewriteDraft";
        fullName = "tokuly.chat.v1.AssistService/RewriteDraft";
        path = "/tokuly.chat.v1.AssistService/RewriteDraft";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.chat.v1.RewriteDraftRequest";
        responseType = "tokuly.chat.v1.RewriteDraftResponse";
        deprecated = false;
      };
      "SetAiMessageConsent" = {
        camelName = "setAiMessageConsent";
        fullName = "tokuly.chat.v1.AssistService/SetAiMessageConsent";
        path = "/tokuly.chat.v1.AssistService/SetAiMessageConsent";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.chat.v1.SetAiMessageConsentRequest";
        responseType = "tokuly.chat.v1.SetAiMessageConsentResponse";
        deprecated = false;
      };
      "SetBotEnabled" = {
        camelName = "setBotEnabled";
        fullName = "tokuly.chat.v1.AssistService/SetBotEnabled";
        path = "/tokuly.chat.v1.AssistService/SetBotEnabled";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.chat.v1.SetBotEnabledRequest";
        responseType = "tokuly.chat.v1.SetBotEnabledResponse";
        deprecated = false;
      };
      "SetBotToolAllowed" = {
        camelName = "setBotToolAllowed";
        fullName = "tokuly.chat.v1.AssistService/SetBotToolAllowed";
        path = "/tokuly.chat.v1.AssistService/SetBotToolAllowed";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.chat.v1.SetBotToolAllowedRequest";
        responseType = "tokuly.chat.v1.SetBotToolAllowedResponse";
        deprecated = false;
      };
      "SetOwnApiKey" = {
        camelName = "setOwnApiKey";
        fullName = "tokuly.chat.v1.AssistService/SetOwnApiKey";
        path = "/tokuly.chat.v1.AssistService/SetOwnApiKey";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.chat.v1.SetOwnApiKeyRequest";
        responseType = "tokuly.chat.v1.SetOwnApiKeyResponse";
        deprecated = false;
      };
      "SuggestReplies" = {
        camelName = "suggestReplies";
        fullName = "tokuly.chat.v1.AssistService/SuggestReplies";
        path = "/tokuly.chat.v1.AssistService/SuggestReplies";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.chat.v1.SuggestRepliesRequest";
        responseType = "tokuly.chat.v1.SuggestRepliesResponse";
        deprecated = false;
      };
      "TranslateMessage" = {
        camelName = "translateMessage";
        fullName = "tokuly.chat.v1.AssistService/TranslateMessage";
        path = "/tokuly.chat.v1.AssistService/TranslateMessage";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.chat.v1.TranslateMessageRequest";
        responseType = "tokuly.chat.v1.TranslateMessageResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.chat.v1.CallService" = {
    domain = "chat";
    version = "v1";
    methods = {
      "DeclineCall" = {
        camelName = "declineCall";
        fullName = "tokuly.chat.v1.CallService/DeclineCall";
        path = "/tokuly.chat.v1.CallService/DeclineCall";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.chat.v1.DeclineCallRequest";
        responseType = "tokuly.chat.v1.DeclineCallResponse";
        deprecated = false;
      };
      "GetCall" = {
        camelName = "getCall";
        fullName = "tokuly.chat.v1.CallService/GetCall";
        path = "/tokuly.chat.v1.CallService/GetCall";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.chat.v1.GetCallRequest";
        responseType = "tokuly.chat.v1.GetCallResponse";
        deprecated = false;
      };
      "JoinCall" = {
        camelName = "joinCall";
        fullName = "tokuly.chat.v1.CallService/JoinCall";
        path = "/tokuly.chat.v1.CallService/JoinCall";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.chat.v1.JoinCallRequest";
        responseType = "tokuly.chat.v1.JoinCallResponse";
        deprecated = false;
      };
      "LeaveCall" = {
        camelName = "leaveCall";
        fullName = "tokuly.chat.v1.CallService/LeaveCall";
        path = "/tokuly.chat.v1.CallService/LeaveCall";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.chat.v1.LeaveCallRequest";
        responseType = "tokuly.chat.v1.LeaveCallResponse";
        deprecated = false;
      };
      "ListCalls" = {
        camelName = "listCalls";
        fullName = "tokuly.chat.v1.CallService/ListCalls";
        path = "/tokuly.chat.v1.CallService/ListCalls";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.chat.v1.ListCallsRequest";
        responseType = "tokuly.chat.v1.ListCallsResponse";
        deprecated = false;
      };
      "StartCall" = {
        camelName = "startCall";
        fullName = "tokuly.chat.v1.CallService/StartCall";
        path = "/tokuly.chat.v1.CallService/StartCall";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.chat.v1.StartCallRequest";
        responseType = "tokuly.chat.v1.StartCallResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.chat.v1.ConversationService" = {
    domain = "chat";
    version = "v1";
    methods = {
      "AddMembers" = {
        camelName = "addMembers";
        fullName = "tokuly.chat.v1.ConversationService/AddMembers";
        path = "/tokuly.chat.v1.ConversationService/AddMembers";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.chat.v1.AddMembersRequest";
        responseType = "tokuly.chat.v1.AddMembersResponse";
        deprecated = false;
      };
      "CreateGroup" = {
        camelName = "createGroup";
        fullName = "tokuly.chat.v1.ConversationService/CreateGroup";
        path = "/tokuly.chat.v1.ConversationService/CreateGroup";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.chat.v1.CreateGroupRequest";
        responseType = "tokuly.chat.v1.CreateGroupResponse";
        deprecated = false;
      };
      "GetCapabilities" = {
        camelName = "getCapabilities";
        fullName = "tokuly.chat.v1.ConversationService/GetCapabilities";
        path = "/tokuly.chat.v1.ConversationService/GetCapabilities";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.chat.v1.GetCapabilitiesRequest";
        responseType = "tokuly.chat.v1.GetCapabilitiesResponse";
        deprecated = false;
      };
      "GetConversation" = {
        camelName = "getConversation";
        fullName = "tokuly.chat.v1.ConversationService/GetConversation";
        path = "/tokuly.chat.v1.ConversationService/GetConversation";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.chat.v1.GetConversationRequest";
        responseType = "tokuly.chat.v1.GetConversationResponse";
        deprecated = false;
      };
      "GetUnreadCounts" = {
        camelName = "getUnreadCounts";
        fullName = "tokuly.chat.v1.ConversationService/GetUnreadCounts";
        path = "/tokuly.chat.v1.ConversationService/GetUnreadCounts";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.chat.v1.GetUnreadCountsRequest";
        responseType = "tokuly.chat.v1.GetUnreadCountsResponse";
        deprecated = false;
      };
      "HideConversation" = {
        camelName = "hideConversation";
        fullName = "tokuly.chat.v1.ConversationService/HideConversation";
        path = "/tokuly.chat.v1.ConversationService/HideConversation";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.chat.v1.HideConversationRequest";
        responseType = "tokuly.chat.v1.HideConversationResponse";
        deprecated = false;
      };
      "LeaveConversation" = {
        camelName = "leaveConversation";
        fullName = "tokuly.chat.v1.ConversationService/LeaveConversation";
        path = "/tokuly.chat.v1.ConversationService/LeaveConversation";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.chat.v1.LeaveConversationRequest";
        responseType = "tokuly.chat.v1.LeaveConversationResponse";
        deprecated = false;
      };
      "ListConversations" = {
        camelName = "listConversations";
        fullName = "tokuly.chat.v1.ConversationService/ListConversations";
        path = "/tokuly.chat.v1.ConversationService/ListConversations";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.chat.v1.ListConversationsRequest";
        responseType = "tokuly.chat.v1.ListConversationsResponse";
        deprecated = false;
      };
      "ListMembers" = {
        camelName = "listMembers";
        fullName = "tokuly.chat.v1.ConversationService/ListMembers";
        path = "/tokuly.chat.v1.ConversationService/ListMembers";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.chat.v1.ListMembersRequest";
        responseType = "tokuly.chat.v1.ListMembersResponse";
        deprecated = false;
      };
      "MarkRead" = {
        camelName = "markRead";
        fullName = "tokuly.chat.v1.ConversationService/MarkRead";
        path = "/tokuly.chat.v1.ConversationService/MarkRead";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.chat.v1.MarkReadRequest";
        responseType = "tokuly.chat.v1.MarkReadResponse";
        deprecated = false;
      };
      "OpenDirect" = {
        camelName = "openDirect";
        fullName = "tokuly.chat.v1.ConversationService/OpenDirect";
        path = "/tokuly.chat.v1.ConversationService/OpenDirect";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.chat.v1.OpenDirectRequest";
        responseType = "tokuly.chat.v1.OpenDirectResponse";
        deprecated = false;
      };
      "RemoveMember" = {
        camelName = "removeMember";
        fullName = "tokuly.chat.v1.ConversationService/RemoveMember";
        path = "/tokuly.chat.v1.ConversationService/RemoveMember";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.chat.v1.RemoveMemberRequest";
        responseType = "tokuly.chat.v1.RemoveMemberResponse";
        deprecated = false;
      };
      "RespondToRequest" = {
        camelName = "respondToRequest";
        fullName = "tokuly.chat.v1.ConversationService/RespondToRequest";
        path = "/tokuly.chat.v1.ConversationService/RespondToRequest";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.chat.v1.RespondToRequestRequest";
        responseType = "tokuly.chat.v1.RespondToRequestResponse";
        deprecated = false;
      };
      "SetMemberRole" = {
        camelName = "setMemberRole";
        fullName = "tokuly.chat.v1.ConversationService/SetMemberRole";
        path = "/tokuly.chat.v1.ConversationService/SetMemberRole";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.chat.v1.SetMemberRoleRequest";
        responseType = "tokuly.chat.v1.SetMemberRoleResponse";
        deprecated = false;
      };
      "UpdateGroup" = {
        camelName = "updateGroup";
        fullName = "tokuly.chat.v1.ConversationService/UpdateGroup";
        path = "/tokuly.chat.v1.ConversationService/UpdateGroup";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.chat.v1.UpdateGroupRequest";
        responseType = "tokuly.chat.v1.UpdateGroupResponse";
        deprecated = false;
      };
      "UpdatePreferences" = {
        camelName = "updatePreferences";
        fullName = "tokuly.chat.v1.ConversationService/UpdatePreferences";
        path = "/tokuly.chat.v1.ConversationService/UpdatePreferences";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.chat.v1.UpdatePreferencesRequest";
        responseType = "tokuly.chat.v1.UpdatePreferencesResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.chat.v1.MessageService" = {
    domain = "chat";
    version = "v1";
    methods = {
      "AddReaction" = {
        camelName = "addReaction";
        fullName = "tokuly.chat.v1.MessageService/AddReaction";
        path = "/tokuly.chat.v1.MessageService/AddReaction";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.chat.v1.AddReactionRequest";
        responseType = "tokuly.chat.v1.AddReactionResponse";
        deprecated = false;
      };
      "DeleteMessage" = {
        camelName = "deleteMessage";
        fullName = "tokuly.chat.v1.MessageService/DeleteMessage";
        path = "/tokuly.chat.v1.MessageService/DeleteMessage";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.chat.v1.DeleteMessageRequest";
        responseType = "tokuly.chat.v1.DeleteMessageResponse";
        deprecated = false;
      };
      "EditMessage" = {
        camelName = "editMessage";
        fullName = "tokuly.chat.v1.MessageService/EditMessage";
        path = "/tokuly.chat.v1.MessageService/EditMessage";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.chat.v1.EditMessageRequest";
        responseType = "tokuly.chat.v1.EditMessageResponse";
        deprecated = false;
      };
      "ForwardMessages" = {
        camelName = "forwardMessages";
        fullName = "tokuly.chat.v1.MessageService/ForwardMessages";
        path = "/tokuly.chat.v1.MessageService/ForwardMessages";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.chat.v1.ForwardMessagesRequest";
        responseType = "tokuly.chat.v1.ForwardMessagesResponse";
        deprecated = false;
      };
      "GetMessage" = {
        camelName = "getMessage";
        fullName = "tokuly.chat.v1.MessageService/GetMessage";
        path = "/tokuly.chat.v1.MessageService/GetMessage";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.chat.v1.GetMessageRequest";
        responseType = "tokuly.chat.v1.GetMessageResponse";
        deprecated = false;
      };
      "ListMessages" = {
        camelName = "listMessages";
        fullName = "tokuly.chat.v1.MessageService/ListMessages";
        path = "/tokuly.chat.v1.MessageService/ListMessages";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.chat.v1.ListMessagesRequest";
        responseType = "tokuly.chat.v1.ListMessagesResponse";
        deprecated = false;
      };
      "ListPinnedMessages" = {
        camelName = "listPinnedMessages";
        fullName = "tokuly.chat.v1.MessageService/ListPinnedMessages";
        path = "/tokuly.chat.v1.MessageService/ListPinnedMessages";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.chat.v1.ListPinnedMessagesRequest";
        responseType = "tokuly.chat.v1.ListPinnedMessagesResponse";
        deprecated = false;
      };
      "ListReactions" = {
        camelName = "listReactions";
        fullName = "tokuly.chat.v1.MessageService/ListReactions";
        path = "/tokuly.chat.v1.MessageService/ListReactions";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.chat.v1.ListReactionsRequest";
        responseType = "tokuly.chat.v1.ListReactionsResponse";
        deprecated = false;
      };
      "ListReadReceipts" = {
        camelName = "listReadReceipts";
        fullName = "tokuly.chat.v1.MessageService/ListReadReceipts";
        path = "/tokuly.chat.v1.MessageService/ListReadReceipts";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.chat.v1.ListReadReceiptsRequest";
        responseType = "tokuly.chat.v1.ListReadReceiptsResponse";
        deprecated = false;
      };
      "ListSharedMedia" = {
        camelName = "listSharedMedia";
        fullName = "tokuly.chat.v1.MessageService/ListSharedMedia";
        path = "/tokuly.chat.v1.MessageService/ListSharedMedia";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.chat.v1.ListSharedMediaRequest";
        responseType = "tokuly.chat.v1.ListSharedMediaResponse";
        deprecated = false;
      };
      "PinMessage" = {
        camelName = "pinMessage";
        fullName = "tokuly.chat.v1.MessageService/PinMessage";
        path = "/tokuly.chat.v1.MessageService/PinMessage";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.chat.v1.PinMessageRequest";
        responseType = "tokuly.chat.v1.PinMessageResponse";
        deprecated = false;
      };
      "RemoveReaction" = {
        camelName = "removeReaction";
        fullName = "tokuly.chat.v1.MessageService/RemoveReaction";
        path = "/tokuly.chat.v1.MessageService/RemoveReaction";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.chat.v1.RemoveReactionRequest";
        responseType = "tokuly.chat.v1.RemoveReactionResponse";
        deprecated = false;
      };
      "SearchMessages" = {
        camelName = "searchMessages";
        fullName = "tokuly.chat.v1.MessageService/SearchMessages";
        path = "/tokuly.chat.v1.MessageService/SearchMessages";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.chat.v1.SearchMessagesRequest";
        responseType = "tokuly.chat.v1.SearchMessagesResponse";
        deprecated = false;
      };
      "SendHello" = {
        camelName = "sendHello";
        fullName = "tokuly.chat.v1.MessageService/SendHello";
        path = "/tokuly.chat.v1.MessageService/SendHello";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.chat.v1.SendHelloRequest";
        responseType = "tokuly.chat.v1.SendHelloResponse";
        deprecated = false;
      };
      "SendMessage" = {
        camelName = "sendMessage";
        fullName = "tokuly.chat.v1.MessageService/SendMessage";
        path = "/tokuly.chat.v1.MessageService/SendMessage";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.chat.v1.SendMessageRequest";
        responseType = "tokuly.chat.v1.SendMessageResponse";
        deprecated = false;
      };
      "UnpinMessage" = {
        camelName = "unpinMessage";
        fullName = "tokuly.chat.v1.MessageService/UnpinMessage";
        path = "/tokuly.chat.v1.MessageService/UnpinMessage";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.chat.v1.UnpinMessageRequest";
        responseType = "tokuly.chat.v1.UnpinMessageResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.chat.v1.PovService" = {
    domain = "chat";
    version = "v1";
    methods = {
      "AnswerPov" = {
        camelName = "answerPov";
        fullName = "tokuly.chat.v1.PovService/AnswerPov";
        path = "/tokuly.chat.v1.PovService/AnswerPov";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.chat.v1.AnswerPovRequest";
        responseType = "tokuly.chat.v1.AnswerPovResponse";
        deprecated = false;
      };
      "CancelPov" = {
        camelName = "cancelPov";
        fullName = "tokuly.chat.v1.PovService/CancelPov";
        path = "/tokuly.chat.v1.PovService/CancelPov";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.chat.v1.CancelPovRequest";
        responseType = "tokuly.chat.v1.CancelPovResponse";
        deprecated = false;
      };
      "DeclinePov" = {
        camelName = "declinePov";
        fullName = "tokuly.chat.v1.PovService/DeclinePov";
        path = "/tokuly.chat.v1.PovService/DeclinePov";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.chat.v1.DeclinePovRequest";
        responseType = "tokuly.chat.v1.DeclinePovResponse";
        deprecated = false;
      };
      "RequestPov" = {
        camelName = "requestPov";
        fullName = "tokuly.chat.v1.PovService/RequestPov";
        path = "/tokuly.chat.v1.PovService/RequestPov";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.chat.v1.RequestPovRequest";
        responseType = "tokuly.chat.v1.RequestPovResponse";
        deprecated = false;
      };
      "SavePov" = {
        camelName = "savePov";
        fullName = "tokuly.chat.v1.PovService/SavePov";
        path = "/tokuly.chat.v1.PovService/SavePov";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.chat.v1.SavePovRequest";
        responseType = "tokuly.chat.v1.SavePovResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.community.v1.CommunityBoardService" = {
    domain = "community";
    version = "v1";
    methods = {
      "ClosePoll" = {
        camelName = "closePoll";
        fullName = "tokuly.community.v1.CommunityBoardService/ClosePoll";
        path = "/tokuly.community.v1.CommunityBoardService/ClosePoll";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.community.v1.ClosePollRequest";
        responseType = "tokuly.community.v1.ClosePollResponse";
        deprecated = false;
      };
      "CreateChannel" = {
        camelName = "createChannel";
        fullName = "tokuly.community.v1.CommunityBoardService/CreateChannel";
        path = "/tokuly.community.v1.CommunityBoardService/CreateChannel";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.community.v1.CreateChannelRequest";
        responseType = "tokuly.community.v1.CreateChannelResponse";
        deprecated = false;
      };
      "CreateReply" = {
        camelName = "createReply";
        fullName = "tokuly.community.v1.CommunityBoardService/CreateReply";
        path = "/tokuly.community.v1.CommunityBoardService/CreateReply";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.community.v1.CreateReplyRequest";
        responseType = "tokuly.community.v1.CreateReplyResponse";
        deprecated = false;
      };
      "CreateThread" = {
        camelName = "createThread";
        fullName = "tokuly.community.v1.CommunityBoardService/CreateThread";
        path = "/tokuly.community.v1.CommunityBoardService/CreateThread";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.community.v1.CreateThreadRequest";
        responseType = "tokuly.community.v1.CreateThreadResponse";
        deprecated = false;
      };
      "DeleteChannel" = {
        camelName = "deleteChannel";
        fullName = "tokuly.community.v1.CommunityBoardService/DeleteChannel";
        path = "/tokuly.community.v1.CommunityBoardService/DeleteChannel";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.community.v1.DeleteChannelRequest";
        responseType = "tokuly.community.v1.DeleteChannelResponse";
        deprecated = false;
      };
      "DeleteReply" = {
        camelName = "deleteReply";
        fullName = "tokuly.community.v1.CommunityBoardService/DeleteReply";
        path = "/tokuly.community.v1.CommunityBoardService/DeleteReply";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.community.v1.DeleteReplyRequest";
        responseType = "tokuly.community.v1.DeleteReplyResponse";
        deprecated = false;
      };
      "DeleteThread" = {
        camelName = "deleteThread";
        fullName = "tokuly.community.v1.CommunityBoardService/DeleteThread";
        path = "/tokuly.community.v1.CommunityBoardService/DeleteThread";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.community.v1.DeleteThreadRequest";
        responseType = "tokuly.community.v1.DeleteThreadResponse";
        deprecated = false;
      };
      "GetReply" = {
        camelName = "getReply";
        fullName = "tokuly.community.v1.CommunityBoardService/GetReply";
        path = "/tokuly.community.v1.CommunityBoardService/GetReply";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.community.v1.GetReplyRequest";
        responseType = "tokuly.community.v1.GetReplyResponse";
        deprecated = false;
      };
      "GetThread" = {
        camelName = "getThread";
        fullName = "tokuly.community.v1.CommunityBoardService/GetThread";
        path = "/tokuly.community.v1.CommunityBoardService/GetThread";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.community.v1.GetThreadRequest";
        responseType = "tokuly.community.v1.GetThreadResponse";
        deprecated = false;
      };
      "ListAnnouncements" = {
        camelName = "listAnnouncements";
        fullName = "tokuly.community.v1.CommunityBoardService/ListAnnouncements";
        path = "/tokuly.community.v1.CommunityBoardService/ListAnnouncements";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.community.v1.ListAnnouncementsRequest";
        responseType = "tokuly.community.v1.ListAnnouncementsResponse";
        deprecated = false;
      };
      "ListChannels" = {
        camelName = "listChannels";
        fullName = "tokuly.community.v1.CommunityBoardService/ListChannels";
        path = "/tokuly.community.v1.CommunityBoardService/ListChannels";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.community.v1.ListChannelsRequest";
        responseType = "tokuly.community.v1.ListChannelsResponse";
        deprecated = false;
      };
      "ListFollowedThreads" = {
        camelName = "listFollowedThreads";
        fullName = "tokuly.community.v1.CommunityBoardService/ListFollowedThreads";
        path = "/tokuly.community.v1.CommunityBoardService/ListFollowedThreads";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.community.v1.ListFollowedThreadsRequest";
        responseType = "tokuly.community.v1.ListFollowedThreadsResponse";
        deprecated = false;
      };
      "ListReplies" = {
        camelName = "listReplies";
        fullName = "tokuly.community.v1.CommunityBoardService/ListReplies";
        path = "/tokuly.community.v1.CommunityBoardService/ListReplies";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.community.v1.ListRepliesRequest";
        responseType = "tokuly.community.v1.ListRepliesResponse";
        deprecated = false;
      };
      "ListThreads" = {
        camelName = "listThreads";
        fullName = "tokuly.community.v1.CommunityBoardService/ListThreads";
        path = "/tokuly.community.v1.CommunityBoardService/ListThreads";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.community.v1.ListThreadsRequest";
        responseType = "tokuly.community.v1.ListThreadsResponse";
        deprecated = false;
      };
      "LockThread" = {
        camelName = "lockThread";
        fullName = "tokuly.community.v1.CommunityBoardService/LockThread";
        path = "/tokuly.community.v1.CommunityBoardService/LockThread";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.community.v1.LockThreadRequest";
        responseType = "tokuly.community.v1.LockThreadResponse";
        deprecated = false;
      };
      "MarkRead" = {
        camelName = "markRead";
        fullName = "tokuly.community.v1.CommunityBoardService/MarkRead";
        path = "/tokuly.community.v1.CommunityBoardService/MarkRead";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.community.v1.MarkReadRequest";
        responseType = "tokuly.community.v1.MarkReadResponse";
        deprecated = false;
      };
      "PinThread" = {
        camelName = "pinThread";
        fullName = "tokuly.community.v1.CommunityBoardService/PinThread";
        path = "/tokuly.community.v1.CommunityBoardService/PinThread";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.community.v1.PinThreadRequest";
        responseType = "tokuly.community.v1.PinThreadResponse";
        deprecated = false;
      };
      "ReorderChannels" = {
        camelName = "reorderChannels";
        fullName = "tokuly.community.v1.CommunityBoardService/ReorderChannels";
        path = "/tokuly.community.v1.CommunityBoardService/ReorderChannels";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.community.v1.ReorderChannelsRequest";
        responseType = "tokuly.community.v1.ReorderChannelsResponse";
        deprecated = false;
      };
      "SetAnnouncement" = {
        camelName = "setAnnouncement";
        fullName = "tokuly.community.v1.CommunityBoardService/SetAnnouncement";
        path = "/tokuly.community.v1.CommunityBoardService/SetAnnouncement";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.community.v1.SetAnnouncementRequest";
        responseType = "tokuly.community.v1.SetAnnouncementResponse";
        deprecated = false;
      };
      "SetThreadFollow" = {
        camelName = "setThreadFollow";
        fullName = "tokuly.community.v1.CommunityBoardService/SetThreadFollow";
        path = "/tokuly.community.v1.CommunityBoardService/SetThreadFollow";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.community.v1.SetThreadFollowRequest";
        responseType = "tokuly.community.v1.SetThreadFollowResponse";
        deprecated = false;
      };
      "UpdateChannel" = {
        camelName = "updateChannel";
        fullName = "tokuly.community.v1.CommunityBoardService/UpdateChannel";
        path = "/tokuly.community.v1.CommunityBoardService/UpdateChannel";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.community.v1.UpdateChannelRequest";
        responseType = "tokuly.community.v1.UpdateChannelResponse";
        deprecated = false;
      };
      "UpdateReply" = {
        camelName = "updateReply";
        fullName = "tokuly.community.v1.CommunityBoardService/UpdateReply";
        path = "/tokuly.community.v1.CommunityBoardService/UpdateReply";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.community.v1.UpdateReplyRequest";
        responseType = "tokuly.community.v1.UpdateReplyResponse";
        deprecated = false;
      };
      "UpdateThread" = {
        camelName = "updateThread";
        fullName = "tokuly.community.v1.CommunityBoardService/UpdateThread";
        path = "/tokuly.community.v1.CommunityBoardService/UpdateThread";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.community.v1.UpdateThreadRequest";
        responseType = "tokuly.community.v1.UpdateThreadResponse";
        deprecated = false;
      };
      "VotePoll" = {
        camelName = "votePoll";
        fullName = "tokuly.community.v1.CommunityBoardService/VotePoll";
        path = "/tokuly.community.v1.CommunityBoardService/VotePoll";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.community.v1.VotePollRequest";
        responseType = "tokuly.community.v1.VotePollResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.community.v1.CommunityDiscoveryService" = {
    domain = "community";
    version = "v1";
    methods = {
      "ListDirectory" = {
        camelName = "listDirectory";
        fullName = "tokuly.community.v1.CommunityDiscoveryService/ListDirectory";
        path = "/tokuly.community.v1.CommunityDiscoveryService/ListDirectory";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.community.v1.ListDirectoryRequest";
        responseType = "tokuly.community.v1.ListDirectoryResponse";
        deprecated = false;
      };
      "ListFriendsCommunities" = {
        camelName = "listFriendsCommunities";
        fullName = "tokuly.community.v1.CommunityDiscoveryService/ListFriendsCommunities";
        path = "/tokuly.community.v1.CommunityDiscoveryService/ListFriendsCommunities";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.community.v1.ListFriendsCommunitiesRequest";
        responseType = "tokuly.community.v1.ListFriendsCommunitiesResponse";
        deprecated = false;
      };
      "ListPopularTags" = {
        camelName = "listPopularTags";
        fullName = "tokuly.community.v1.CommunityDiscoveryService/ListPopularTags";
        path = "/tokuly.community.v1.CommunityDiscoveryService/ListPopularTags";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.community.v1.ListPopularTagsRequest";
        responseType = "tokuly.community.v1.ListPopularTagsResponse";
        deprecated = false;
      };
      "ListSchoolCommunities" = {
        camelName = "listSchoolCommunities";
        fullName = "tokuly.community.v1.CommunityDiscoveryService/ListSchoolCommunities";
        path = "/tokuly.community.v1.CommunityDiscoveryService/ListSchoolCommunities";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.community.v1.ListSchoolCommunitiesRequest";
        responseType = "tokuly.community.v1.ListSchoolCommunitiesResponse";
        deprecated = false;
      };
      "ListTrending" = {
        camelName = "listTrending";
        fullName = "tokuly.community.v1.CommunityDiscoveryService/ListTrending";
        path = "/tokuly.community.v1.CommunityDiscoveryService/ListTrending";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.community.v1.ListTrendingRequest";
        responseType = "tokuly.community.v1.ListTrendingResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.community.v1.CommunityEventService" = {
    domain = "community";
    version = "v1";
    methods = {
      "CancelEvent" = {
        camelName = "cancelEvent";
        fullName = "tokuly.community.v1.CommunityEventService/CancelEvent";
        path = "/tokuly.community.v1.CommunityEventService/CancelEvent";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.community.v1.CancelEventRequest";
        responseType = "tokuly.community.v1.CancelEventResponse";
        deprecated = false;
      };
      "CheckIn" = {
        camelName = "checkIn";
        fullName = "tokuly.community.v1.CommunityEventService/CheckIn";
        path = "/tokuly.community.v1.CommunityEventService/CheckIn";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.community.v1.CheckInRequest";
        responseType = "tokuly.community.v1.CheckInResponse";
        deprecated = false;
      };
      "CheckInAttendee" = {
        camelName = "checkInAttendee";
        fullName = "tokuly.community.v1.CommunityEventService/CheckInAttendee";
        path = "/tokuly.community.v1.CommunityEventService/CheckInAttendee";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.community.v1.CheckInAttendeeRequest";
        responseType = "tokuly.community.v1.CheckInAttendeeResponse";
        deprecated = false;
      };
      "CreateEvent" = {
        camelName = "createEvent";
        fullName = "tokuly.community.v1.CommunityEventService/CreateEvent";
        path = "/tokuly.community.v1.CommunityEventService/CreateEvent";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.community.v1.CreateEventRequest";
        responseType = "tokuly.community.v1.CreateEventResponse";
        deprecated = false;
      };
      "DeleteEvent" = {
        camelName = "deleteEvent";
        fullName = "tokuly.community.v1.CommunityEventService/DeleteEvent";
        path = "/tokuly.community.v1.CommunityEventService/DeleteEvent";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.community.v1.DeleteEventRequest";
        responseType = "tokuly.community.v1.DeleteEventResponse";
        deprecated = false;
      };
      "GetCheckInCode" = {
        camelName = "getCheckInCode";
        fullName = "tokuly.community.v1.CommunityEventService/GetCheckInCode";
        path = "/tokuly.community.v1.CommunityEventService/GetCheckInCode";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.community.v1.GetCheckInCodeRequest";
        responseType = "tokuly.community.v1.GetCheckInCodeResponse";
        deprecated = false;
      };
      "GetEvent" = {
        camelName = "getEvent";
        fullName = "tokuly.community.v1.CommunityEventService/GetEvent";
        path = "/tokuly.community.v1.CommunityEventService/GetEvent";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.community.v1.GetEventRequest";
        responseType = "tokuly.community.v1.GetEventResponse";
        deprecated = false;
      };
      "ListAttendees" = {
        camelName = "listAttendees";
        fullName = "tokuly.community.v1.CommunityEventService/ListAttendees";
        path = "/tokuly.community.v1.CommunityEventService/ListAttendees";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.community.v1.ListAttendeesRequest";
        responseType = "tokuly.community.v1.ListAttendeesResponse";
        deprecated = false;
      };
      "ListEvents" = {
        camelName = "listEvents";
        fullName = "tokuly.community.v1.CommunityEventService/ListEvents";
        path = "/tokuly.community.v1.CommunityEventService/ListEvents";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.community.v1.ListEventsRequest";
        responseType = "tokuly.community.v1.ListEventsResponse";
        deprecated = false;
      };
      "ListMyEvents" = {
        camelName = "listMyEvents";
        fullName = "tokuly.community.v1.CommunityEventService/ListMyEvents";
        path = "/tokuly.community.v1.CommunityEventService/ListMyEvents";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.community.v1.ListMyEventsRequest";
        responseType = "tokuly.community.v1.ListMyEventsResponse";
        deprecated = false;
      };
      "Rsvp" = {
        camelName = "rsvp";
        fullName = "tokuly.community.v1.CommunityEventService/Rsvp";
        path = "/tokuly.community.v1.CommunityEventService/Rsvp";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.community.v1.RsvpRequest";
        responseType = "tokuly.community.v1.RsvpResponse";
        deprecated = false;
      };
      "UpdateEvent" = {
        camelName = "updateEvent";
        fullName = "tokuly.community.v1.CommunityEventService/UpdateEvent";
        path = "/tokuly.community.v1.CommunityEventService/UpdateEvent";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.community.v1.UpdateEventRequest";
        responseType = "tokuly.community.v1.UpdateEventResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.community.v1.CommunityModerationService" = {
    domain = "community";
    version = "v1";
    methods = {
      "BanMember" = {
        camelName = "banMember";
        fullName = "tokuly.community.v1.CommunityModerationService/BanMember";
        path = "/tokuly.community.v1.CommunityModerationService/BanMember";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.community.v1.BanMemberRequest";
        responseType = "tokuly.community.v1.BanMemberResponse";
        deprecated = false;
      };
      "ClearTimeout" = {
        camelName = "clearTimeout";
        fullName = "tokuly.community.v1.CommunityModerationService/ClearTimeout";
        path = "/tokuly.community.v1.CommunityModerationService/ClearTimeout";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.community.v1.ClearTimeoutRequest";
        responseType = "tokuly.community.v1.ClearTimeoutResponse";
        deprecated = false;
      };
      "GetContentHistory" = {
        camelName = "getContentHistory";
        fullName = "tokuly.community.v1.CommunityModerationService/GetContentHistory";
        path = "/tokuly.community.v1.CommunityModerationService/GetContentHistory";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.community.v1.GetContentHistoryRequest";
        responseType = "tokuly.community.v1.GetContentHistoryResponse";
        deprecated = false;
      };
      "GetSafetySettings" = {
        camelName = "getSafetySettings";
        fullName = "tokuly.community.v1.CommunityModerationService/GetSafetySettings";
        path = "/tokuly.community.v1.CommunityModerationService/GetSafetySettings";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.community.v1.GetSafetySettingsRequest";
        responseType = "tokuly.community.v1.GetSafetySettingsResponse";
        deprecated = false;
      };
      "ListBans" = {
        camelName = "listBans";
        fullName = "tokuly.community.v1.CommunityModerationService/ListBans";
        path = "/tokuly.community.v1.CommunityModerationService/ListBans";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.community.v1.ListBansRequest";
        responseType = "tokuly.community.v1.ListBansResponse";
        deprecated = false;
      };
      "ListModerationLog" = {
        camelName = "listModerationLog";
        fullName = "tokuly.community.v1.CommunityModerationService/ListModerationLog";
        path = "/tokuly.community.v1.CommunityModerationService/ListModerationLog";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.community.v1.ListModerationLogRequest";
        responseType = "tokuly.community.v1.ListModerationLogResponse";
        deprecated = false;
      };
      "ListReviewQueue" = {
        camelName = "listReviewQueue";
        fullName = "tokuly.community.v1.CommunityModerationService/ListReviewQueue";
        path = "/tokuly.community.v1.CommunityModerationService/ListReviewQueue";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.community.v1.ListReviewQueueRequest";
        responseType = "tokuly.community.v1.ListReviewQueueResponse";
        deprecated = false;
      };
      "RemoveMember" = {
        camelName = "removeMember";
        fullName = "tokuly.community.v1.CommunityModerationService/RemoveMember";
        path = "/tokuly.community.v1.CommunityModerationService/RemoveMember";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.community.v1.RemoveMemberRequest";
        responseType = "tokuly.community.v1.RemoveMemberResponse";
        deprecated = false;
      };
      "RevealAuthor" = {
        camelName = "revealAuthor";
        fullName = "tokuly.community.v1.CommunityModerationService/RevealAuthor";
        path = "/tokuly.community.v1.CommunityModerationService/RevealAuthor";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.community.v1.RevealAuthorRequest";
        responseType = "tokuly.community.v1.RevealAuthorResponse";
        deprecated = false;
      };
      "ReviewPost" = {
        camelName = "reviewPost";
        fullName = "tokuly.community.v1.CommunityModerationService/ReviewPost";
        path = "/tokuly.community.v1.CommunityModerationService/ReviewPost";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.community.v1.ReviewPostRequest";
        responseType = "tokuly.community.v1.ReviewPostResponse";
        deprecated = false;
      };
      "SetSlowMode" = {
        camelName = "setSlowMode";
        fullName = "tokuly.community.v1.CommunityModerationService/SetSlowMode";
        path = "/tokuly.community.v1.CommunityModerationService/SetSlowMode";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.community.v1.SetSlowModeRequest";
        responseType = "tokuly.community.v1.SetSlowModeResponse";
        deprecated = false;
      };
      "TimeoutMember" = {
        camelName = "timeoutMember";
        fullName = "tokuly.community.v1.CommunityModerationService/TimeoutMember";
        path = "/tokuly.community.v1.CommunityModerationService/TimeoutMember";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.community.v1.TimeoutMemberRequest";
        responseType = "tokuly.community.v1.TimeoutMemberResponse";
        deprecated = false;
      };
      "UnbanMember" = {
        camelName = "unbanMember";
        fullName = "tokuly.community.v1.CommunityModerationService/UnbanMember";
        path = "/tokuly.community.v1.CommunityModerationService/UnbanMember";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.community.v1.UnbanMemberRequest";
        responseType = "tokuly.community.v1.UnbanMemberResponse";
        deprecated = false;
      };
      "UpdateSafetySettings" = {
        camelName = "updateSafetySettings";
        fullName = "tokuly.community.v1.CommunityModerationService/UpdateSafetySettings";
        path = "/tokuly.community.v1.CommunityModerationService/UpdateSafetySettings";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.community.v1.UpdateSafetySettingsRequest";
        responseType = "tokuly.community.v1.UpdateSafetySettingsResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.community.v1.CommunityService" = {
    domain = "community";
    version = "v1";
    methods = {
      "CancelJoinRequest" = {
        camelName = "cancelJoinRequest";
        fullName = "tokuly.community.v1.CommunityService/CancelJoinRequest";
        path = "/tokuly.community.v1.CommunityService/CancelJoinRequest";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.community.v1.CancelJoinRequestRequest";
        responseType = "tokuly.community.v1.CancelJoinRequestResponse";
        deprecated = false;
      };
      "CheckHandle" = {
        camelName = "checkHandle";
        fullName = "tokuly.community.v1.CommunityService/CheckHandle";
        path = "/tokuly.community.v1.CommunityService/CheckHandle";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.community.v1.CheckHandleRequest";
        responseType = "tokuly.community.v1.CheckHandleResponse";
        deprecated = false;
      };
      "CreateCommunity" = {
        camelName = "createCommunity";
        fullName = "tokuly.community.v1.CommunityService/CreateCommunity";
        path = "/tokuly.community.v1.CommunityService/CreateCommunity";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.community.v1.CreateCommunityRequest";
        responseType = "tokuly.community.v1.CreateCommunityResponse";
        deprecated = false;
      };
      "CreateInvite" = {
        camelName = "createInvite";
        fullName = "tokuly.community.v1.CommunityService/CreateInvite";
        path = "/tokuly.community.v1.CommunityService/CreateInvite";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.community.v1.CreateInviteRequest";
        responseType = "tokuly.community.v1.CreateInviteResponse";
        deprecated = false;
      };
      "DeleteCommunity" = {
        camelName = "deleteCommunity";
        fullName = "tokuly.community.v1.CommunityService/DeleteCommunity";
        path = "/tokuly.community.v1.CommunityService/DeleteCommunity";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.community.v1.DeleteCommunityRequest";
        responseType = "tokuly.community.v1.DeleteCommunityResponse";
        deprecated = false;
      };
      "GetCommunity" = {
        camelName = "getCommunity";
        fullName = "tokuly.community.v1.CommunityService/GetCommunity";
        path = "/tokuly.community.v1.CommunityService/GetCommunity";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.community.v1.GetCommunityRequest";
        responseType = "tokuly.community.v1.GetCommunityResponse";
        deprecated = false;
      };
      "GetMember" = {
        camelName = "getMember";
        fullName = "tokuly.community.v1.CommunityService/GetMember";
        path = "/tokuly.community.v1.CommunityService/GetMember";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.community.v1.GetMemberRequest";
        responseType = "tokuly.community.v1.GetMemberResponse";
        deprecated = false;
      };
      "JoinCommunity" = {
        camelName = "joinCommunity";
        fullName = "tokuly.community.v1.CommunityService/JoinCommunity";
        path = "/tokuly.community.v1.CommunityService/JoinCommunity";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.community.v1.JoinCommunityRequest";
        responseType = "tokuly.community.v1.JoinCommunityResponse";
        deprecated = false;
      };
      "LeaveCommunity" = {
        camelName = "leaveCommunity";
        fullName = "tokuly.community.v1.CommunityService/LeaveCommunity";
        path = "/tokuly.community.v1.CommunityService/LeaveCommunity";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.community.v1.LeaveCommunityRequest";
        responseType = "tokuly.community.v1.LeaveCommunityResponse";
        deprecated = false;
      };
      "ListInvites" = {
        camelName = "listInvites";
        fullName = "tokuly.community.v1.CommunityService/ListInvites";
        path = "/tokuly.community.v1.CommunityService/ListInvites";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.community.v1.ListInvitesRequest";
        responseType = "tokuly.community.v1.ListInvitesResponse";
        deprecated = false;
      };
      "ListJoinRequests" = {
        camelName = "listJoinRequests";
        fullName = "tokuly.community.v1.CommunityService/ListJoinRequests";
        path = "/tokuly.community.v1.CommunityService/ListJoinRequests";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.community.v1.ListJoinRequestsRequest";
        responseType = "tokuly.community.v1.ListJoinRequestsResponse";
        deprecated = false;
      };
      "ListMembers" = {
        camelName = "listMembers";
        fullName = "tokuly.community.v1.CommunityService/ListMembers";
        path = "/tokuly.community.v1.CommunityService/ListMembers";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.community.v1.ListMembersRequest";
        responseType = "tokuly.community.v1.ListMembersResponse";
        deprecated = false;
      };
      "ListMyCommunities" = {
        camelName = "listMyCommunities";
        fullName = "tokuly.community.v1.CommunityService/ListMyCommunities";
        path = "/tokuly.community.v1.CommunityService/ListMyCommunities";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.community.v1.ListMyCommunitiesRequest";
        responseType = "tokuly.community.v1.ListMyCommunitiesResponse";
        deprecated = false;
      };
      "ListUserCommunities" = {
        camelName = "listUserCommunities";
        fullName = "tokuly.community.v1.CommunityService/ListUserCommunities";
        path = "/tokuly.community.v1.CommunityService/ListUserCommunities";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.community.v1.ListUserCommunitiesRequest";
        responseType = "tokuly.community.v1.ListUserCommunitiesResponse";
        deprecated = false;
      };
      "PreviewInvite" = {
        camelName = "previewInvite";
        fullName = "tokuly.community.v1.CommunityService/PreviewInvite";
        path = "/tokuly.community.v1.CommunityService/PreviewInvite";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.community.v1.PreviewInviteRequest";
        responseType = "tokuly.community.v1.PreviewInviteResponse";
        deprecated = false;
      };
      "RespondJoinRequest" = {
        camelName = "respondJoinRequest";
        fullName = "tokuly.community.v1.CommunityService/RespondJoinRequest";
        path = "/tokuly.community.v1.CommunityService/RespondJoinRequest";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.community.v1.RespondJoinRequestRequest";
        responseType = "tokuly.community.v1.RespondJoinRequestResponse";
        deprecated = false;
      };
      "RevokeInvite" = {
        camelName = "revokeInvite";
        fullName = "tokuly.community.v1.CommunityService/RevokeInvite";
        path = "/tokuly.community.v1.CommunityService/RevokeInvite";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.community.v1.RevokeInviteRequest";
        responseType = "tokuly.community.v1.RevokeInviteResponse";
        deprecated = false;
      };
      "SetMemberRole" = {
        camelName = "setMemberRole";
        fullName = "tokuly.community.v1.CommunityService/SetMemberRole";
        path = "/tokuly.community.v1.CommunityService/SetMemberRole";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.community.v1.SetMemberRoleRequest";
        responseType = "tokuly.community.v1.SetMemberRoleResponse";
        deprecated = false;
      };
      "TransferOwnership" = {
        camelName = "transferOwnership";
        fullName = "tokuly.community.v1.CommunityService/TransferOwnership";
        path = "/tokuly.community.v1.CommunityService/TransferOwnership";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.community.v1.TransferOwnershipRequest";
        responseType = "tokuly.community.v1.TransferOwnershipResponse";
        deprecated = false;
      };
      "UpdateCommunity" = {
        camelName = "updateCommunity";
        fullName = "tokuly.community.v1.CommunityService/UpdateCommunity";
        path = "/tokuly.community.v1.CommunityService/UpdateCommunity";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.community.v1.UpdateCommunityRequest";
        responseType = "tokuly.community.v1.UpdateCommunityResponse";
        deprecated = false;
      };
      "UpdateMembership" = {
        camelName = "updateMembership";
        fullName = "tokuly.community.v1.CommunityService/UpdateMembership";
        path = "/tokuly.community.v1.CommunityService/UpdateMembership";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.community.v1.UpdateMembershipRequest";
        responseType = "tokuly.community.v1.UpdateMembershipResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.dev.v1.AppService" = {
    domain = "dev";
    version = "v1";
    methods = {
      "CreateApp" = {
        camelName = "createApp";
        fullName = "tokuly.dev.v1.AppService/CreateApp";
        path = "/tokuly.dev.v1.AppService/CreateApp";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.dev.v1.CreateAppRequest";
        responseType = "tokuly.dev.v1.CreateAppResponse";
        deprecated = false;
      };
      "DeleteApp" = {
        camelName = "deleteApp";
        fullName = "tokuly.dev.v1.AppService/DeleteApp";
        path = "/tokuly.dev.v1.AppService/DeleteApp";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.dev.v1.DeleteAppRequest";
        responseType = "tokuly.dev.v1.DeleteAppResponse";
        deprecated = false;
      };
      "GetApp" = {
        camelName = "getApp";
        fullName = "tokuly.dev.v1.AppService/GetApp";
        path = "/tokuly.dev.v1.AppService/GetApp";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.dev.v1.GetAppRequest";
        responseType = "tokuly.dev.v1.GetAppResponse";
        deprecated = false;
      };
      "ListAppUsers" = {
        camelName = "listAppUsers";
        fullName = "tokuly.dev.v1.AppService/ListAppUsers";
        path = "/tokuly.dev.v1.AppService/ListAppUsers";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.dev.v1.ListAppUsersRequest";
        responseType = "tokuly.dev.v1.ListAppUsersResponse";
        deprecated = false;
      };
      "ListApps" = {
        camelName = "listApps";
        fullName = "tokuly.dev.v1.AppService/ListApps";
        path = "/tokuly.dev.v1.AppService/ListApps";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.dev.v1.ListAppsRequest";
        responseType = "tokuly.dev.v1.ListAppsResponse";
        deprecated = false;
      };
      "RotateClientSecret" = {
        camelName = "rotateClientSecret";
        fullName = "tokuly.dev.v1.AppService/RotateClientSecret";
        path = "/tokuly.dev.v1.AppService/RotateClientSecret";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.dev.v1.RotateClientSecretRequest";
        responseType = "tokuly.dev.v1.RotateClientSecretResponse";
        deprecated = false;
      };
      "UpdateApp" = {
        camelName = "updateApp";
        fullName = "tokuly.dev.v1.AppService/UpdateApp";
        path = "/tokuly.dev.v1.AppService/UpdateApp";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.dev.v1.UpdateAppRequest";
        responseType = "tokuly.dev.v1.UpdateAppResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.dev.v1.AuthorizationService" = {
    domain = "dev";
    version = "v1";
    methods = {
      "ApproveAuthorization" = {
        camelName = "approveAuthorization";
        fullName = "tokuly.dev.v1.AuthorizationService/ApproveAuthorization";
        path = "/tokuly.dev.v1.AuthorizationService/ApproveAuthorization";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.dev.v1.ApproveAuthorizationRequest";
        responseType = "tokuly.dev.v1.ApproveAuthorizationResponse";
        deprecated = false;
      };
      "ApproveDevice" = {
        camelName = "approveDevice";
        fullName = "tokuly.dev.v1.AuthorizationService/ApproveDevice";
        path = "/tokuly.dev.v1.AuthorizationService/ApproveDevice";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.dev.v1.ApproveDeviceRequest";
        responseType = "tokuly.dev.v1.ApproveDeviceResponse";
        deprecated = false;
      };
      "DenyAuthorization" = {
        camelName = "denyAuthorization";
        fullName = "tokuly.dev.v1.AuthorizationService/DenyAuthorization";
        path = "/tokuly.dev.v1.AuthorizationService/DenyAuthorization";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.dev.v1.DenyAuthorizationRequest";
        responseType = "tokuly.dev.v1.DenyAuthorizationResponse";
        deprecated = false;
      };
      "DenyDevice" = {
        camelName = "denyDevice";
        fullName = "tokuly.dev.v1.AuthorizationService/DenyDevice";
        path = "/tokuly.dev.v1.AuthorizationService/DenyDevice";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.dev.v1.DenyDeviceRequest";
        responseType = "tokuly.dev.v1.DenyDeviceResponse";
        deprecated = false;
      };
      "GetConsent" = {
        camelName = "getConsent";
        fullName = "tokuly.dev.v1.AuthorizationService/GetConsent";
        path = "/tokuly.dev.v1.AuthorizationService/GetConsent";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.dev.v1.GetConsentRequest";
        responseType = "tokuly.dev.v1.GetConsentResponse";
        deprecated = false;
      };
      "GetDeviceConsent" = {
        camelName = "getDeviceConsent";
        fullName = "tokuly.dev.v1.AuthorizationService/GetDeviceConsent";
        path = "/tokuly.dev.v1.AuthorizationService/GetDeviceConsent";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.dev.v1.GetDeviceConsentRequest";
        responseType = "tokuly.dev.v1.GetDeviceConsentResponse";
        deprecated = false;
      };
      "GetPublicApp" = {
        camelName = "getPublicApp";
        fullName = "tokuly.dev.v1.AuthorizationService/GetPublicApp";
        path = "/tokuly.dev.v1.AuthorizationService/GetPublicApp";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.dev.v1.GetPublicAppRequest";
        responseType = "tokuly.dev.v1.GetPublicAppResponse";
        deprecated = false;
      };
      "ListAuthorizedApps" = {
        camelName = "listAuthorizedApps";
        fullName = "tokuly.dev.v1.AuthorizationService/ListAuthorizedApps";
        path = "/tokuly.dev.v1.AuthorizationService/ListAuthorizedApps";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.dev.v1.ListAuthorizedAppsRequest";
        responseType = "tokuly.dev.v1.ListAuthorizedAppsResponse";
        deprecated = false;
      };
      "RevokeAuthorizedApp" = {
        camelName = "revokeAuthorizedApp";
        fullName = "tokuly.dev.v1.AuthorizationService/RevokeAuthorizedApp";
        path = "/tokuly.dev.v1.AuthorizationService/RevokeAuthorizedApp";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.dev.v1.RevokeAuthorizedAppRequest";
        responseType = "tokuly.dev.v1.RevokeAuthorizedAppResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.dev.v1.BotService" = {
    domain = "dev";
    version = "v1";
    methods = {
      "AcceptBotTransfer" = {
        camelName = "acceptBotTransfer";
        fullName = "tokuly.dev.v1.BotService/AcceptBotTransfer";
        path = "/tokuly.dev.v1.BotService/AcceptBotTransfer";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.dev.v1.AcceptBotTransferRequest";
        responseType = "tokuly.dev.v1.AcceptBotTransferResponse";
        deprecated = false;
      };
      "CancelBotTransfer" = {
        camelName = "cancelBotTransfer";
        fullName = "tokuly.dev.v1.BotService/CancelBotTransfer";
        path = "/tokuly.dev.v1.BotService/CancelBotTransfer";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.dev.v1.CancelBotTransferRequest";
        responseType = "tokuly.dev.v1.CancelBotTransferResponse";
        deprecated = false;
      };
      "CreateBot" = {
        camelName = "createBot";
        fullName = "tokuly.dev.v1.BotService/CreateBot";
        path = "/tokuly.dev.v1.BotService/CreateBot";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.dev.v1.CreateBotRequest";
        responseType = "tokuly.dev.v1.CreateBotResponse";
        deprecated = false;
      };
      "CreateBotToken" = {
        camelName = "createBotToken";
        fullName = "tokuly.dev.v1.BotService/CreateBotToken";
        path = "/tokuly.dev.v1.BotService/CreateBotToken";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.dev.v1.CreateBotTokenRequest";
        responseType = "tokuly.dev.v1.CreateBotTokenResponse";
        deprecated = false;
      };
      "DeleteBot" = {
        camelName = "deleteBot";
        fullName = "tokuly.dev.v1.BotService/DeleteBot";
        path = "/tokuly.dev.v1.BotService/DeleteBot";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.dev.v1.DeleteBotRequest";
        responseType = "tokuly.dev.v1.DeleteBotResponse";
        deprecated = false;
      };
      "GetBot" = {
        camelName = "getBot";
        fullName = "tokuly.dev.v1.BotService/GetBot";
        path = "/tokuly.dev.v1.BotService/GetBot";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.dev.v1.GetBotRequest";
        responseType = "tokuly.dev.v1.GetBotResponse";
        deprecated = false;
      };
      "ListBotTokens" = {
        camelName = "listBotTokens";
        fullName = "tokuly.dev.v1.BotService/ListBotTokens";
        path = "/tokuly.dev.v1.BotService/ListBotTokens";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.dev.v1.ListBotTokensRequest";
        responseType = "tokuly.dev.v1.ListBotTokensResponse";
        deprecated = false;
      };
      "ListBotTransfers" = {
        camelName = "listBotTransfers";
        fullName = "tokuly.dev.v1.BotService/ListBotTransfers";
        path = "/tokuly.dev.v1.BotService/ListBotTransfers";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.dev.v1.ListBotTransfersRequest";
        responseType = "tokuly.dev.v1.ListBotTransfersResponse";
        deprecated = false;
      };
      "ListBots" = {
        camelName = "listBots";
        fullName = "tokuly.dev.v1.BotService/ListBots";
        path = "/tokuly.dev.v1.BotService/ListBots";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.dev.v1.ListBotsRequest";
        responseType = "tokuly.dev.v1.ListBotsResponse";
        deprecated = false;
      };
      "OfferBotTransfer" = {
        camelName = "offerBotTransfer";
        fullName = "tokuly.dev.v1.BotService/OfferBotTransfer";
        path = "/tokuly.dev.v1.BotService/OfferBotTransfer";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.dev.v1.OfferBotTransferRequest";
        responseType = "tokuly.dev.v1.OfferBotTransferResponse";
        deprecated = false;
      };
      "RevokeBotToken" = {
        camelName = "revokeBotToken";
        fullName = "tokuly.dev.v1.BotService/RevokeBotToken";
        path = "/tokuly.dev.v1.BotService/RevokeBotToken";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.dev.v1.RevokeBotTokenRequest";
        responseType = "tokuly.dev.v1.RevokeBotTokenResponse";
        deprecated = false;
      };
      "SetBotDisabled" = {
        camelName = "setBotDisabled";
        fullName = "tokuly.dev.v1.BotService/SetBotDisabled";
        path = "/tokuly.dev.v1.BotService/SetBotDisabled";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.dev.v1.SetBotDisabledRequest";
        responseType = "tokuly.dev.v1.SetBotDisabledResponse";
        deprecated = false;
      };
      "UpdateBot" = {
        camelName = "updateBot";
        fullName = "tokuly.dev.v1.BotService/UpdateBot";
        path = "/tokuly.dev.v1.BotService/UpdateBot";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.dev.v1.UpdateBotRequest";
        responseType = "tokuly.dev.v1.UpdateBotResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.dev.v1.MiniAppReviewService" = {
    domain = "dev";
    version = "v1";
    methods = {
      "ListMiniAppReviews" = {
        camelName = "listMiniAppReviews";
        fullName = "tokuly.dev.v1.MiniAppReviewService/ListMiniAppReviews";
        path = "/tokuly.dev.v1.MiniAppReviewService/ListMiniAppReviews";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.dev.v1.ListMiniAppReviewsRequest";
        responseType = "tokuly.dev.v1.ListMiniAppReviewsResponse";
        deprecated = false;
      };
      "ReviewMiniApp" = {
        camelName = "reviewMiniApp";
        fullName = "tokuly.dev.v1.MiniAppReviewService/ReviewMiniApp";
        path = "/tokuly.dev.v1.MiniAppReviewService/ReviewMiniApp";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.dev.v1.ReviewMiniAppRequest";
        responseType = "tokuly.dev.v1.ReviewMiniAppResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.dev.v1.MiniAppService" = {
    domain = "dev";
    version = "v1";
    methods = {
      "CheckMiniAppFriends" = {
        camelName = "checkMiniAppFriends";
        fullName = "tokuly.dev.v1.MiniAppService/CheckMiniAppFriends";
        path = "/tokuly.dev.v1.MiniAppService/CheckMiniAppFriends";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.dev.v1.CheckMiniAppFriendsRequest";
        responseType = "tokuly.dev.v1.CheckMiniAppFriendsResponse";
        deprecated = false;
      };
      "DeleteMiniApp" = {
        camelName = "deleteMiniApp";
        fullName = "tokuly.dev.v1.MiniAppService/DeleteMiniApp";
        path = "/tokuly.dev.v1.MiniAppService/DeleteMiniApp";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.dev.v1.DeleteMiniAppRequest";
        responseType = "tokuly.dev.v1.DeleteMiniAppResponse";
        deprecated = false;
      };
      "GetMiniApp" = {
        camelName = "getMiniApp";
        fullName = "tokuly.dev.v1.MiniAppService/GetMiniApp";
        path = "/tokuly.dev.v1.MiniAppService/GetMiniApp";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.dev.v1.GetMiniAppRequest";
        responseType = "tokuly.dev.v1.GetMiniAppResponse";
        deprecated = false;
      };
      "GetMiniAppPeople" = {
        camelName = "getMiniAppPeople";
        fullName = "tokuly.dev.v1.MiniAppService/GetMiniAppPeople";
        path = "/tokuly.dev.v1.MiniAppService/GetMiniAppPeople";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.dev.v1.GetMiniAppPeopleRequest";
        responseType = "tokuly.dev.v1.GetMiniAppPeopleResponse";
        deprecated = false;
      };
      "GetMiniAppReview" = {
        camelName = "getMiniAppReview";
        fullName = "tokuly.dev.v1.MiniAppService/GetMiniAppReview";
        path = "/tokuly.dev.v1.MiniAppService/GetMiniAppReview";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.dev.v1.GetMiniAppReviewRequest";
        responseType = "tokuly.dev.v1.GetMiniAppReviewResponse";
        deprecated = false;
      };
      "GrantMiniApp" = {
        camelName = "grantMiniApp";
        fullName = "tokuly.dev.v1.MiniAppService/GrantMiniApp";
        path = "/tokuly.dev.v1.MiniAppService/GrantMiniApp";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.dev.v1.GrantMiniAppRequest";
        responseType = "tokuly.dev.v1.GrantMiniAppResponse";
        deprecated = false;
      };
      "ListMiniAppScopes" = {
        camelName = "listMiniAppScopes";
        fullName = "tokuly.dev.v1.MiniAppService/ListMiniAppScopes";
        path = "/tokuly.dev.v1.MiniAppService/ListMiniAppScopes";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.dev.v1.ListMiniAppScopesRequest";
        responseType = "tokuly.dev.v1.ListMiniAppScopesResponse";
        deprecated = false;
      };
      "ListMiniApps" = {
        camelName = "listMiniApps";
        fullName = "tokuly.dev.v1.MiniAppService/ListMiniApps";
        path = "/tokuly.dev.v1.MiniAppService/ListMiniApps";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.dev.v1.ListMiniAppsRequest";
        responseType = "tokuly.dev.v1.ListMiniAppsResponse";
        deprecated = false;
      };
      "RevokeMiniAppGrant" = {
        camelName = "revokeMiniAppGrant";
        fullName = "tokuly.dev.v1.MiniAppService/RevokeMiniAppGrant";
        path = "/tokuly.dev.v1.MiniAppService/RevokeMiniAppGrant";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.dev.v1.RevokeMiniAppGrantRequest";
        responseType = "tokuly.dev.v1.RevokeMiniAppGrantResponse";
        deprecated = false;
      };
      "SetMiniAppManifest" = {
        camelName = "setMiniAppManifest";
        fullName = "tokuly.dev.v1.MiniAppService/SetMiniAppManifest";
        path = "/tokuly.dev.v1.MiniAppService/SetMiniAppManifest";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.dev.v1.SetMiniAppManifestRequest";
        responseType = "tokuly.dev.v1.SetMiniAppManifestResponse";
        deprecated = false;
      };
      "StartMiniAppSignIn" = {
        camelName = "startMiniAppSignIn";
        fullName = "tokuly.dev.v1.MiniAppService/StartMiniAppSignIn";
        path = "/tokuly.dev.v1.MiniAppService/StartMiniAppSignIn";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.dev.v1.StartMiniAppSignInRequest";
        responseType = "tokuly.dev.v1.StartMiniAppSignInResponse";
        deprecated = false;
      };
      "SubmitMiniApp" = {
        camelName = "submitMiniApp";
        fullName = "tokuly.dev.v1.MiniAppService/SubmitMiniApp";
        path = "/tokuly.dev.v1.MiniAppService/SubmitMiniApp";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.dev.v1.SubmitMiniAppRequest";
        responseType = "tokuly.dev.v1.SubmitMiniAppResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.dev.v1.ReferenceService" = {
    domain = "dev";
    version = "v1";
    methods = {
      "GetMethod" = {
        camelName = "getMethod";
        fullName = "tokuly.dev.v1.ReferenceService/GetMethod";
        path = "/tokuly.dev.v1.ReferenceService/GetMethod";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.dev.v1.GetMethodRequest";
        responseType = "tokuly.dev.v1.GetMethodResponse";
        deprecated = false;
      };
      "ListServices" = {
        camelName = "listServices";
        fullName = "tokuly.dev.v1.ReferenceService/ListServices";
        path = "/tokuly.dev.v1.ReferenceService/ListServices";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.dev.v1.ListServicesRequest";
        responseType = "tokuly.dev.v1.ListServicesResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.dev.v1.TokenService" = {
    domain = "dev";
    version = "v1";
    methods = {
      "CreateToken" = {
        camelName = "createToken";
        fullName = "tokuly.dev.v1.TokenService/CreateToken";
        path = "/tokuly.dev.v1.TokenService/CreateToken";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.dev.v1.CreateTokenRequest";
        responseType = "tokuly.dev.v1.CreateTokenResponse";
        deprecated = false;
      };
      "GetCurrentToken" = {
        camelName = "getCurrentToken";
        fullName = "tokuly.dev.v1.TokenService/GetCurrentToken";
        path = "/tokuly.dev.v1.TokenService/GetCurrentToken";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.dev.v1.GetCurrentTokenRequest";
        responseType = "tokuly.dev.v1.GetCurrentTokenResponse";
        deprecated = false;
      };
      "ListScopes" = {
        camelName = "listScopes";
        fullName = "tokuly.dev.v1.TokenService/ListScopes";
        path = "/tokuly.dev.v1.TokenService/ListScopes";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.dev.v1.ListScopesRequest";
        responseType = "tokuly.dev.v1.ListScopesResponse";
        deprecated = false;
      };
      "ListTokens" = {
        camelName = "listTokens";
        fullName = "tokuly.dev.v1.TokenService/ListTokens";
        path = "/tokuly.dev.v1.TokenService/ListTokens";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.dev.v1.ListTokensRequest";
        responseType = "tokuly.dev.v1.ListTokensResponse";
        deprecated = false;
      };
      "RevokeToken" = {
        camelName = "revokeToken";
        fullName = "tokuly.dev.v1.TokenService/RevokeToken";
        path = "/tokuly.dev.v1.TokenService/RevokeToken";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.dev.v1.RevokeTokenRequest";
        responseType = "tokuly.dev.v1.RevokeTokenResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.dev.v1.UsageService" = {
    domain = "dev";
    version = "v1";
    methods = {
      "GetUsage" = {
        camelName = "getUsage";
        fullName = "tokuly.dev.v1.UsageService/GetUsage";
        path = "/tokuly.dev.v1.UsageService/GetUsage";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.dev.v1.GetUsageRequest";
        responseType = "tokuly.dev.v1.GetUsageResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.dev.v1.WebhookService" = {
    domain = "dev";
    version = "v1";
    methods = {
      "CreateWebhook" = {
        camelName = "createWebhook";
        fullName = "tokuly.dev.v1.WebhookService/CreateWebhook";
        path = "/tokuly.dev.v1.WebhookService/CreateWebhook";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.dev.v1.CreateWebhookRequest";
        responseType = "tokuly.dev.v1.CreateWebhookResponse";
        deprecated = false;
      };
      "DeleteWebhook" = {
        camelName = "deleteWebhook";
        fullName = "tokuly.dev.v1.WebhookService/DeleteWebhook";
        path = "/tokuly.dev.v1.WebhookService/DeleteWebhook";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.dev.v1.DeleteWebhookRequest";
        responseType = "tokuly.dev.v1.DeleteWebhookResponse";
        deprecated = false;
      };
      "GetDelivery" = {
        camelName = "getDelivery";
        fullName = "tokuly.dev.v1.WebhookService/GetDelivery";
        path = "/tokuly.dev.v1.WebhookService/GetDelivery";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.dev.v1.GetDeliveryRequest";
        responseType = "tokuly.dev.v1.GetDeliveryResponse";
        deprecated = false;
      };
      "GetWebhook" = {
        camelName = "getWebhook";
        fullName = "tokuly.dev.v1.WebhookService/GetWebhook";
        path = "/tokuly.dev.v1.WebhookService/GetWebhook";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.dev.v1.GetWebhookRequest";
        responseType = "tokuly.dev.v1.GetWebhookResponse";
        deprecated = false;
      };
      "ListDeliveries" = {
        camelName = "listDeliveries";
        fullName = "tokuly.dev.v1.WebhookService/ListDeliveries";
        path = "/tokuly.dev.v1.WebhookService/ListDeliveries";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.dev.v1.ListDeliveriesRequest";
        responseType = "tokuly.dev.v1.ListDeliveriesResponse";
        deprecated = false;
      };
      "ListEventTypes" = {
        camelName = "listEventTypes";
        fullName = "tokuly.dev.v1.WebhookService/ListEventTypes";
        path = "/tokuly.dev.v1.WebhookService/ListEventTypes";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.dev.v1.ListEventTypesRequest";
        responseType = "tokuly.dev.v1.ListEventTypesResponse";
        deprecated = false;
      };
      "ListWebhooks" = {
        camelName = "listWebhooks";
        fullName = "tokuly.dev.v1.WebhookService/ListWebhooks";
        path = "/tokuly.dev.v1.WebhookService/ListWebhooks";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.dev.v1.ListWebhooksRequest";
        responseType = "tokuly.dev.v1.ListWebhooksResponse";
        deprecated = false;
      };
      "PingWebhook" = {
        camelName = "pingWebhook";
        fullName = "tokuly.dev.v1.WebhookService/PingWebhook";
        path = "/tokuly.dev.v1.WebhookService/PingWebhook";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.dev.v1.PingWebhookRequest";
        responseType = "tokuly.dev.v1.PingWebhookResponse";
        deprecated = false;
      };
      "ReplayDelivery" = {
        camelName = "replayDelivery";
        fullName = "tokuly.dev.v1.WebhookService/ReplayDelivery";
        path = "/tokuly.dev.v1.WebhookService/ReplayDelivery";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.dev.v1.ReplayDeliveryRequest";
        responseType = "tokuly.dev.v1.ReplayDeliveryResponse";
        deprecated = false;
      };
      "RotateWebhookSecret" = {
        camelName = "rotateWebhookSecret";
        fullName = "tokuly.dev.v1.WebhookService/RotateWebhookSecret";
        path = "/tokuly.dev.v1.WebhookService/RotateWebhookSecret";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.dev.v1.RotateWebhookSecretRequest";
        responseType = "tokuly.dev.v1.RotateWebhookSecretResponse";
        deprecated = false;
      };
      "UpdateWebhook" = {
        camelName = "updateWebhook";
        fullName = "tokuly.dev.v1.WebhookService/UpdateWebhook";
        path = "/tokuly.dev.v1.WebhookService/UpdateWebhook";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.dev.v1.UpdateWebhookRequest";
        responseType = "tokuly.dev.v1.UpdateWebhookResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.emoji.v1.EmojiAdminService" = {
    domain = "emoji";
    version = "v1";
    methods = {
      "AddEmoji" = {
        camelName = "addEmoji";
        fullName = "tokuly.emoji.v1.EmojiAdminService/AddEmoji";
        path = "/tokuly.emoji.v1.EmojiAdminService/AddEmoji";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.emoji.v1.AddEmojiRequest";
        responseType = "tokuly.emoji.v1.AddEmojiResponse";
        deprecated = false;
      };
      "ApproveEmoji" = {
        camelName = "approveEmoji";
        fullName = "tokuly.emoji.v1.EmojiAdminService/ApproveEmoji";
        path = "/tokuly.emoji.v1.EmojiAdminService/ApproveEmoji";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.emoji.v1.ApproveEmojiRequest";
        responseType = "tokuly.emoji.v1.ApproveEmojiResponse";
        deprecated = false;
      };
      "BulkDeleteEmoji" = {
        camelName = "bulkDeleteEmoji";
        fullName = "tokuly.emoji.v1.EmojiAdminService/BulkDeleteEmoji";
        path = "/tokuly.emoji.v1.EmojiAdminService/BulkDeleteEmoji";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.emoji.v1.BulkDeleteEmojiRequest";
        responseType = "tokuly.emoji.v1.BulkDeleteEmojiResponse";
        deprecated = false;
      };
      "BulkUpdateEmoji" = {
        camelName = "bulkUpdateEmoji";
        fullName = "tokuly.emoji.v1.EmojiAdminService/BulkUpdateEmoji";
        path = "/tokuly.emoji.v1.EmojiAdminService/BulkUpdateEmoji";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.emoji.v1.BulkUpdateEmojiRequest";
        responseType = "tokuly.emoji.v1.BulkUpdateEmojiResponse";
        deprecated = false;
      };
      "CreateCategory" = {
        camelName = "createCategory";
        fullName = "tokuly.emoji.v1.EmojiAdminService/CreateCategory";
        path = "/tokuly.emoji.v1.EmojiAdminService/CreateCategory";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.emoji.v1.CreateCategoryRequest";
        responseType = "tokuly.emoji.v1.CreateCategoryResponse";
        deprecated = false;
      };
      "DeleteCategory" = {
        camelName = "deleteCategory";
        fullName = "tokuly.emoji.v1.EmojiAdminService/DeleteCategory";
        path = "/tokuly.emoji.v1.EmojiAdminService/DeleteCategory";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.emoji.v1.DeleteCategoryRequest";
        responseType = "tokuly.emoji.v1.DeleteCategoryResponse";
        deprecated = false;
      };
      "DeleteEmoji" = {
        camelName = "deleteEmoji";
        fullName = "tokuly.emoji.v1.EmojiAdminService/DeleteEmoji";
        path = "/tokuly.emoji.v1.EmojiAdminService/DeleteEmoji";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.emoji.v1.DeleteEmojiRequest";
        responseType = "tokuly.emoji.v1.DeleteEmojiResponse";
        deprecated = false;
      };
      "DisableEmoji" = {
        camelName = "disableEmoji";
        fullName = "tokuly.emoji.v1.EmojiAdminService/DisableEmoji";
        path = "/tokuly.emoji.v1.EmojiAdminService/DisableEmoji";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.emoji.v1.DisableEmojiRequest";
        responseType = "tokuly.emoji.v1.DisableEmojiResponse";
        deprecated = false;
      };
      "EnableEmoji" = {
        camelName = "enableEmoji";
        fullName = "tokuly.emoji.v1.EmojiAdminService/EnableEmoji";
        path = "/tokuly.emoji.v1.EmojiAdminService/EnableEmoji";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.emoji.v1.EnableEmojiRequest";
        responseType = "tokuly.emoji.v1.EnableEmojiResponse";
        deprecated = false;
      };
      "GetExport" = {
        camelName = "getExport";
        fullName = "tokuly.emoji.v1.EmojiAdminService/GetExport";
        path = "/tokuly.emoji.v1.EmojiAdminService/GetExport";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.emoji.v1.GetExportRequest";
        responseType = "tokuly.emoji.v1.GetExportResponse";
        deprecated = false;
      };
      "GetImport" = {
        camelName = "getImport";
        fullName = "tokuly.emoji.v1.EmojiAdminService/GetImport";
        path = "/tokuly.emoji.v1.EmojiAdminService/GetImport";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.emoji.v1.GetImportRequest";
        responseType = "tokuly.emoji.v1.GetImportResponse";
        deprecated = false;
      };
      "ListEmoji" = {
        camelName = "listEmoji";
        fullName = "tokuly.emoji.v1.EmojiAdminService/ListEmoji";
        path = "/tokuly.emoji.v1.EmojiAdminService/ListEmoji";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.emoji.v1.ListEmojiRequest";
        responseType = "tokuly.emoji.v1.ListEmojiResponse";
        deprecated = false;
      };
      "ListExports" = {
        camelName = "listExports";
        fullName = "tokuly.emoji.v1.EmojiAdminService/ListExports";
        path = "/tokuly.emoji.v1.EmojiAdminService/ListExports";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.emoji.v1.ListExportsRequest";
        responseType = "tokuly.emoji.v1.ListExportsResponse";
        deprecated = false;
      };
      "ListImports" = {
        camelName = "listImports";
        fullName = "tokuly.emoji.v1.EmojiAdminService/ListImports";
        path = "/tokuly.emoji.v1.EmojiAdminService/ListImports";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.emoji.v1.ListImportsRequest";
        responseType = "tokuly.emoji.v1.ListImportsResponse";
        deprecated = false;
      };
      "ListReviewQueue" = {
        camelName = "listReviewQueue";
        fullName = "tokuly.emoji.v1.EmojiAdminService/ListReviewQueue";
        path = "/tokuly.emoji.v1.EmojiAdminService/ListReviewQueue";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.emoji.v1.ListReviewQueueRequest";
        responseType = "tokuly.emoji.v1.ListReviewQueueResponse";
        deprecated = false;
      };
      "ListTrustedSubmitters" = {
        camelName = "listTrustedSubmitters";
        fullName = "tokuly.emoji.v1.EmojiAdminService/ListTrustedSubmitters";
        path = "/tokuly.emoji.v1.EmojiAdminService/ListTrustedSubmitters";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.emoji.v1.ListTrustedSubmittersRequest";
        responseType = "tokuly.emoji.v1.ListTrustedSubmittersResponse";
        deprecated = false;
      };
      "RejectEmoji" = {
        camelName = "rejectEmoji";
        fullName = "tokuly.emoji.v1.EmojiAdminService/RejectEmoji";
        path = "/tokuly.emoji.v1.EmojiAdminService/RejectEmoji";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.emoji.v1.RejectEmojiRequest";
        responseType = "tokuly.emoji.v1.RejectEmojiResponse";
        deprecated = false;
      };
      "RenameCategory" = {
        camelName = "renameCategory";
        fullName = "tokuly.emoji.v1.EmojiAdminService/RenameCategory";
        path = "/tokuly.emoji.v1.EmojiAdminService/RenameCategory";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.emoji.v1.RenameCategoryRequest";
        responseType = "tokuly.emoji.v1.RenameCategoryResponse";
        deprecated = false;
      };
      "ReorderCategories" = {
        camelName = "reorderCategories";
        fullName = "tokuly.emoji.v1.EmojiAdminService/ReorderCategories";
        path = "/tokuly.emoji.v1.EmojiAdminService/ReorderCategories";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.emoji.v1.ReorderCategoriesRequest";
        responseType = "tokuly.emoji.v1.ReorderCategoriesResponse";
        deprecated = false;
      };
      "SetSubmitterTrusted" = {
        camelName = "setSubmitterTrusted";
        fullName = "tokuly.emoji.v1.EmojiAdminService/SetSubmitterTrusted";
        path = "/tokuly.emoji.v1.EmojiAdminService/SetSubmitterTrusted";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.emoji.v1.SetSubmitterTrustedRequest";
        responseType = "tokuly.emoji.v1.SetSubmitterTrustedResponse";
        deprecated = false;
      };
      "StartExport" = {
        camelName = "startExport";
        fullName = "tokuly.emoji.v1.EmojiAdminService/StartExport";
        path = "/tokuly.emoji.v1.EmojiAdminService/StartExport";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.emoji.v1.StartExportRequest";
        responseType = "tokuly.emoji.v1.StartExportResponse";
        deprecated = false;
      };
      "StartImport" = {
        camelName = "startImport";
        fullName = "tokuly.emoji.v1.EmojiAdminService/StartImport";
        path = "/tokuly.emoji.v1.EmojiAdminService/StartImport";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.emoji.v1.StartImportRequest";
        responseType = "tokuly.emoji.v1.StartImportResponse";
        deprecated = false;
      };
      "UpdateEmoji" = {
        camelName = "updateEmoji";
        fullName = "tokuly.emoji.v1.EmojiAdminService/UpdateEmoji";
        path = "/tokuly.emoji.v1.EmojiAdminService/UpdateEmoji";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.emoji.v1.UpdateEmojiRequest";
        responseType = "tokuly.emoji.v1.UpdateEmojiResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.emoji.v1.EmojiService" = {
    domain = "emoji";
    version = "v1";
    methods = {
      "ClearRecentEmoji" = {
        camelName = "clearRecentEmoji";
        fullName = "tokuly.emoji.v1.EmojiService/ClearRecentEmoji";
        path = "/tokuly.emoji.v1.EmojiService/ClearRecentEmoji";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.emoji.v1.ClearRecentEmojiRequest";
        responseType = "tokuly.emoji.v1.ClearRecentEmojiResponse";
        deprecated = false;
      };
      "GetCatalog" = {
        camelName = "getCatalog";
        fullName = "tokuly.emoji.v1.EmojiService/GetCatalog";
        path = "/tokuly.emoji.v1.EmojiService/GetCatalog";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.emoji.v1.GetCatalogRequest";
        responseType = "tokuly.emoji.v1.GetCatalogResponse";
        deprecated = false;
      };
      "GetCatalogChanges" = {
        camelName = "getCatalogChanges";
        fullName = "tokuly.emoji.v1.EmojiService/GetCatalogChanges";
        path = "/tokuly.emoji.v1.EmojiService/GetCatalogChanges";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.emoji.v1.GetCatalogChangesRequest";
        responseType = "tokuly.emoji.v1.GetCatalogChangesResponse";
        deprecated = false;
      };
      "GetDeck" = {
        camelName = "getDeck";
        fullName = "tokuly.emoji.v1.EmojiService/GetDeck";
        path = "/tokuly.emoji.v1.EmojiService/GetDeck";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.emoji.v1.GetDeckRequest";
        responseType = "tokuly.emoji.v1.GetDeckResponse";
        deprecated = false;
      };
      "GetEmoji" = {
        camelName = "getEmoji";
        fullName = "tokuly.emoji.v1.EmojiService/GetEmoji";
        path = "/tokuly.emoji.v1.EmojiService/GetEmoji";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.emoji.v1.GetEmojiRequest";
        responseType = "tokuly.emoji.v1.GetEmojiResponse";
        deprecated = false;
      };
      "ListAuthorEmoji" = {
        camelName = "listAuthorEmoji";
        fullName = "tokuly.emoji.v1.EmojiService/ListAuthorEmoji";
        path = "/tokuly.emoji.v1.EmojiService/ListAuthorEmoji";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.emoji.v1.ListAuthorEmojiRequest";
        responseType = "tokuly.emoji.v1.ListAuthorEmojiResponse";
        deprecated = false;
      };
      "ListCategories" = {
        camelName = "listCategories";
        fullName = "tokuly.emoji.v1.EmojiService/ListCategories";
        path = "/tokuly.emoji.v1.EmojiService/ListCategories";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.emoji.v1.ListCategoriesRequest";
        responseType = "tokuly.emoji.v1.ListCategoriesResponse";
        deprecated = false;
      };
      "ListNewestEmoji" = {
        camelName = "listNewestEmoji";
        fullName = "tokuly.emoji.v1.EmojiService/ListNewestEmoji";
        path = "/tokuly.emoji.v1.EmojiService/ListNewestEmoji";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.emoji.v1.ListNewestEmojiRequest";
        responseType = "tokuly.emoji.v1.ListNewestEmojiResponse";
        deprecated = false;
      };
      "ListPopularEmoji" = {
        camelName = "listPopularEmoji";
        fullName = "tokuly.emoji.v1.EmojiService/ListPopularEmoji";
        path = "/tokuly.emoji.v1.EmojiService/ListPopularEmoji";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.emoji.v1.ListPopularEmojiRequest";
        responseType = "tokuly.emoji.v1.ListPopularEmojiResponse";
        deprecated = false;
      };
      "ListRecentEmoji" = {
        camelName = "listRecentEmoji";
        fullName = "tokuly.emoji.v1.EmojiService/ListRecentEmoji";
        path = "/tokuly.emoji.v1.EmojiService/ListRecentEmoji";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.emoji.v1.ListRecentEmojiRequest";
        responseType = "tokuly.emoji.v1.ListRecentEmojiResponse";
        deprecated = false;
      };
      "RecordUse" = {
        camelName = "recordUse";
        fullName = "tokuly.emoji.v1.EmojiService/RecordUse";
        path = "/tokuly.emoji.v1.EmojiService/RecordUse";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.emoji.v1.RecordUseRequest";
        responseType = "tokuly.emoji.v1.RecordUseResponse";
        deprecated = false;
      };
      "ResetDeck" = {
        camelName = "resetDeck";
        fullName = "tokuly.emoji.v1.EmojiService/ResetDeck";
        path = "/tokuly.emoji.v1.EmojiService/ResetDeck";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.emoji.v1.ResetDeckRequest";
        responseType = "tokuly.emoji.v1.ResetDeckResponse";
        deprecated = false;
      };
      "SearchEmoji" = {
        camelName = "searchEmoji";
        fullName = "tokuly.emoji.v1.EmojiService/SearchEmoji";
        path = "/tokuly.emoji.v1.EmojiService/SearchEmoji";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.emoji.v1.SearchEmojiRequest";
        responseType = "tokuly.emoji.v1.SearchEmojiResponse";
        deprecated = false;
      };
      "SetDeck" = {
        camelName = "setDeck";
        fullName = "tokuly.emoji.v1.EmojiService/SetDeck";
        path = "/tokuly.emoji.v1.EmojiService/SetDeck";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.emoji.v1.SetDeckRequest";
        responseType = "tokuly.emoji.v1.SetDeckResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.emoji.v1.EmojiSubmissionService" = {
    domain = "emoji";
    version = "v1";
    methods = {
      "CheckName" = {
        camelName = "checkName";
        fullName = "tokuly.emoji.v1.EmojiSubmissionService/CheckName";
        path = "/tokuly.emoji.v1.EmojiSubmissionService/CheckName";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.emoji.v1.CheckNameRequest";
        responseType = "tokuly.emoji.v1.CheckNameResponse";
        deprecated = false;
      };
      "GetSubmitterProfile" = {
        camelName = "getSubmitterProfile";
        fullName = "tokuly.emoji.v1.EmojiSubmissionService/GetSubmitterProfile";
        path = "/tokuly.emoji.v1.EmojiSubmissionService/GetSubmitterProfile";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.emoji.v1.GetSubmitterProfileRequest";
        responseType = "tokuly.emoji.v1.GetSubmitterProfileResponse";
        deprecated = false;
      };
      "ListMySubmissions" = {
        camelName = "listMySubmissions";
        fullName = "tokuly.emoji.v1.EmojiSubmissionService/ListMySubmissions";
        path = "/tokuly.emoji.v1.EmojiSubmissionService/ListMySubmissions";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.emoji.v1.ListMySubmissionsRequest";
        responseType = "tokuly.emoji.v1.ListMySubmissionsResponse";
        deprecated = false;
      };
      "SubmitEmoji" = {
        camelName = "submitEmoji";
        fullName = "tokuly.emoji.v1.EmojiSubmissionService/SubmitEmoji";
        path = "/tokuly.emoji.v1.EmojiSubmissionService/SubmitEmoji";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.emoji.v1.SubmitEmojiRequest";
        responseType = "tokuly.emoji.v1.SubmitEmojiResponse";
        deprecated = false;
      };
      "UpdateSubmission" = {
        camelName = "updateSubmission";
        fullName = "tokuly.emoji.v1.EmojiSubmissionService/UpdateSubmission";
        path = "/tokuly.emoji.v1.EmojiSubmissionService/UpdateSubmission";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.emoji.v1.UpdateSubmissionRequest";
        responseType = "tokuly.emoji.v1.UpdateSubmissionResponse";
        deprecated = false;
      };
      "WithdrawSubmission" = {
        camelName = "withdrawSubmission";
        fullName = "tokuly.emoji.v1.EmojiSubmissionService/WithdrawSubmission";
        path = "/tokuly.emoji.v1.EmojiSubmissionService/WithdrawSubmission";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.emoji.v1.WithdrawSubmissionRequest";
        responseType = "tokuly.emoji.v1.WithdrawSubmissionResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.engagement.v1.BookmarkService" = {
    domain = "engagement";
    version = "v1";
    methods = {
      "AddBookmark" = {
        camelName = "addBookmark";
        fullName = "tokuly.engagement.v1.BookmarkService/AddBookmark";
        path = "/tokuly.engagement.v1.BookmarkService/AddBookmark";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.engagement.v1.AddBookmarkRequest";
        responseType = "tokuly.engagement.v1.AddBookmarkResponse";
        deprecated = false;
      };
      "CreateCollection" = {
        camelName = "createCollection";
        fullName = "tokuly.engagement.v1.BookmarkService/CreateCollection";
        path = "/tokuly.engagement.v1.BookmarkService/CreateCollection";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.engagement.v1.CreateCollectionRequest";
        responseType = "tokuly.engagement.v1.CreateCollectionResponse";
        deprecated = false;
      };
      "DeleteCollection" = {
        camelName = "deleteCollection";
        fullName = "tokuly.engagement.v1.BookmarkService/DeleteCollection";
        path = "/tokuly.engagement.v1.BookmarkService/DeleteCollection";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.engagement.v1.DeleteCollectionRequest";
        responseType = "tokuly.engagement.v1.DeleteCollectionResponse";
        deprecated = false;
      };
      "ListBookmarks" = {
        camelName = "listBookmarks";
        fullName = "tokuly.engagement.v1.BookmarkService/ListBookmarks";
        path = "/tokuly.engagement.v1.BookmarkService/ListBookmarks";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.engagement.v1.ListBookmarksRequest";
        responseType = "tokuly.engagement.v1.ListBookmarksResponse";
        deprecated = false;
      };
      "ListCollections" = {
        camelName = "listCollections";
        fullName = "tokuly.engagement.v1.BookmarkService/ListCollections";
        path = "/tokuly.engagement.v1.BookmarkService/ListCollections";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.engagement.v1.ListCollectionsRequest";
        responseType = "tokuly.engagement.v1.ListCollectionsResponse";
        deprecated = false;
      };
      "RemoveBookmark" = {
        camelName = "removeBookmark";
        fullName = "tokuly.engagement.v1.BookmarkService/RemoveBookmark";
        path = "/tokuly.engagement.v1.BookmarkService/RemoveBookmark";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.engagement.v1.RemoveBookmarkRequest";
        responseType = "tokuly.engagement.v1.RemoveBookmarkResponse";
        deprecated = false;
      };
      "UpdateCollection" = {
        camelName = "updateCollection";
        fullName = "tokuly.engagement.v1.BookmarkService/UpdateCollection";
        path = "/tokuly.engagement.v1.BookmarkService/UpdateCollection";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.engagement.v1.UpdateCollectionRequest";
        responseType = "tokuly.engagement.v1.UpdateCollectionResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.engagement.v1.CommentModerationService" = {
    domain = "engagement";
    version = "v1";
    methods = {
      "ApproveComment" = {
        camelName = "approveComment";
        fullName = "tokuly.engagement.v1.CommentModerationService/ApproveComment";
        path = "/tokuly.engagement.v1.CommentModerationService/ApproveComment";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.engagement.v1.ApproveCommentRequest";
        responseType = "tokuly.engagement.v1.ApproveCommentResponse";
        deprecated = false;
      };
      "BlockCommenter" = {
        camelName = "blockCommenter";
        fullName = "tokuly.engagement.v1.CommentModerationService/BlockCommenter";
        path = "/tokuly.engagement.v1.CommentModerationService/BlockCommenter";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.engagement.v1.BlockCommenterRequest";
        responseType = "tokuly.engagement.v1.BlockCommenterResponse";
        deprecated = false;
      };
      "GetModerationSettings" = {
        camelName = "getModerationSettings";
        fullName = "tokuly.engagement.v1.CommentModerationService/GetModerationSettings";
        path = "/tokuly.engagement.v1.CommentModerationService/GetModerationSettings";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.engagement.v1.GetModerationSettingsRequest";
        responseType = "tokuly.engagement.v1.GetModerationSettingsResponse";
        deprecated = false;
      };
      "HideComment" = {
        camelName = "hideComment";
        fullName = "tokuly.engagement.v1.CommentModerationService/HideComment";
        path = "/tokuly.engagement.v1.CommentModerationService/HideComment";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.engagement.v1.HideCommentRequest";
        responseType = "tokuly.engagement.v1.HideCommentResponse";
        deprecated = false;
      };
      "ListBlockedCommenters" = {
        camelName = "listBlockedCommenters";
        fullName = "tokuly.engagement.v1.CommentModerationService/ListBlockedCommenters";
        path = "/tokuly.engagement.v1.CommentModerationService/ListBlockedCommenters";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.engagement.v1.ListBlockedCommentersRequest";
        responseType = "tokuly.engagement.v1.ListBlockedCommentersResponse";
        deprecated = false;
      };
      "ListReceivedComments" = {
        camelName = "listReceivedComments";
        fullName = "tokuly.engagement.v1.CommentModerationService/ListReceivedComments";
        path = "/tokuly.engagement.v1.CommentModerationService/ListReceivedComments";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.engagement.v1.ListReceivedCommentsRequest";
        responseType = "tokuly.engagement.v1.ListReceivedCommentsResponse";
        deprecated = false;
      };
      "UnblockCommenter" = {
        camelName = "unblockCommenter";
        fullName = "tokuly.engagement.v1.CommentModerationService/UnblockCommenter";
        path = "/tokuly.engagement.v1.CommentModerationService/UnblockCommenter";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.engagement.v1.UnblockCommenterRequest";
        responseType = "tokuly.engagement.v1.UnblockCommenterResponse";
        deprecated = false;
      };
      "UpdateModerationSettings" = {
        camelName = "updateModerationSettings";
        fullName = "tokuly.engagement.v1.CommentModerationService/UpdateModerationSettings";
        path = "/tokuly.engagement.v1.CommentModerationService/UpdateModerationSettings";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.engagement.v1.UpdateModerationSettingsRequest";
        responseType = "tokuly.engagement.v1.UpdateModerationSettingsResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.engagement.v1.CommentService" = {
    domain = "engagement";
    version = "v1";
    methods = {
      "CreateComment" = {
        camelName = "createComment";
        fullName = "tokuly.engagement.v1.CommentService/CreateComment";
        path = "/tokuly.engagement.v1.CommentService/CreateComment";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.engagement.v1.CreateCommentRequest";
        responseType = "tokuly.engagement.v1.CreateCommentResponse";
        deprecated = false;
      };
      "DeleteComment" = {
        camelName = "deleteComment";
        fullName = "tokuly.engagement.v1.CommentService/DeleteComment";
        path = "/tokuly.engagement.v1.CommentService/DeleteComment";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.engagement.v1.DeleteCommentRequest";
        responseType = "tokuly.engagement.v1.DeleteCommentResponse";
        deprecated = false;
      };
      "GetComment" = {
        camelName = "getComment";
        fullName = "tokuly.engagement.v1.CommentService/GetComment";
        path = "/tokuly.engagement.v1.CommentService/GetComment";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.engagement.v1.GetCommentRequest";
        responseType = "tokuly.engagement.v1.GetCommentResponse";
        deprecated = false;
      };
      "ListComments" = {
        camelName = "listComments";
        fullName = "tokuly.engagement.v1.CommentService/ListComments";
        path = "/tokuly.engagement.v1.CommentService/ListComments";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.engagement.v1.ListCommentsRequest";
        responseType = "tokuly.engagement.v1.ListCommentsResponse";
        deprecated = false;
      };
      "ListMyComments" = {
        camelName = "listMyComments";
        fullName = "tokuly.engagement.v1.CommentService/ListMyComments";
        path = "/tokuly.engagement.v1.CommentService/ListMyComments";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.engagement.v1.ListMyCommentsRequest";
        responseType = "tokuly.engagement.v1.ListMyCommentsResponse";
        deprecated = false;
      };
      "ListReplies" = {
        camelName = "listReplies";
        fullName = "tokuly.engagement.v1.CommentService/ListReplies";
        path = "/tokuly.engagement.v1.CommentService/ListReplies";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.engagement.v1.ListRepliesRequest";
        responseType = "tokuly.engagement.v1.ListRepliesResponse";
        deprecated = false;
      };
      "PinComment" = {
        camelName = "pinComment";
        fullName = "tokuly.engagement.v1.CommentService/PinComment";
        path = "/tokuly.engagement.v1.CommentService/PinComment";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.engagement.v1.PinCommentRequest";
        responseType = "tokuly.engagement.v1.PinCommentResponse";
        deprecated = false;
      };
      "SetCommentHeart" = {
        camelName = "setCommentHeart";
        fullName = "tokuly.engagement.v1.CommentService/SetCommentHeart";
        path = "/tokuly.engagement.v1.CommentService/SetCommentHeart";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.engagement.v1.SetCommentHeartRequest";
        responseType = "tokuly.engagement.v1.SetCommentHeartResponse";
        deprecated = false;
      };
      "UnpinComment" = {
        camelName = "unpinComment";
        fullName = "tokuly.engagement.v1.CommentService/UnpinComment";
        path = "/tokuly.engagement.v1.CommentService/UnpinComment";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.engagement.v1.UnpinCommentRequest";
        responseType = "tokuly.engagement.v1.UnpinCommentResponse";
        deprecated = false;
      };
      "UpdateComment" = {
        camelName = "updateComment";
        fullName = "tokuly.engagement.v1.CommentService/UpdateComment";
        path = "/tokuly.engagement.v1.CommentService/UpdateComment";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.engagement.v1.UpdateCommentRequest";
        responseType = "tokuly.engagement.v1.UpdateCommentResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.engagement.v1.EngagementService" = {
    domain = "engagement";
    version = "v1";
    methods = {
      "BatchGetEngagement" = {
        camelName = "batchGetEngagement";
        fullName = "tokuly.engagement.v1.EngagementService/BatchGetEngagement";
        path = "/tokuly.engagement.v1.EngagementService/BatchGetEngagement";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.engagement.v1.BatchGetEngagementRequest";
        responseType = "tokuly.engagement.v1.BatchGetEngagementResponse";
        deprecated = false;
      };
      "GetEngagement" = {
        camelName = "getEngagement";
        fullName = "tokuly.engagement.v1.EngagementService/GetEngagement";
        path = "/tokuly.engagement.v1.EngagementService/GetEngagement";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.engagement.v1.GetEngagementRequest";
        responseType = "tokuly.engagement.v1.GetEngagementResponse";
        deprecated = false;
      };
      "GetShareStats" = {
        camelName = "getShareStats";
        fullName = "tokuly.engagement.v1.EngagementService/GetShareStats";
        path = "/tokuly.engagement.v1.EngagementService/GetShareStats";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.engagement.v1.GetShareStatsRequest";
        responseType = "tokuly.engagement.v1.GetShareStatsResponse";
        deprecated = false;
      };
      "RecordShare" = {
        camelName = "recordShare";
        fullName = "tokuly.engagement.v1.EngagementService/RecordShare";
        path = "/tokuly.engagement.v1.EngagementService/RecordShare";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.engagement.v1.RecordShareRequest";
        responseType = "tokuly.engagement.v1.RecordShareResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.engagement.v1.ReactionService" = {
    domain = "engagement";
    version = "v1";
    methods = {
      "GetReactionSettings" = {
        camelName = "getReactionSettings";
        fullName = "tokuly.engagement.v1.ReactionService/GetReactionSettings";
        path = "/tokuly.engagement.v1.ReactionService/GetReactionSettings";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.engagement.v1.GetReactionSettingsRequest";
        responseType = "tokuly.engagement.v1.GetReactionSettingsResponse";
        deprecated = false;
      };
      "ListMyReactions" = {
        camelName = "listMyReactions";
        fullName = "tokuly.engagement.v1.ReactionService/ListMyReactions";
        path = "/tokuly.engagement.v1.ReactionService/ListMyReactions";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.engagement.v1.ListMyReactionsRequest";
        responseType = "tokuly.engagement.v1.ListMyReactionsResponse";
        deprecated = false;
      };
      "ListReactions" = {
        camelName = "listReactions";
        fullName = "tokuly.engagement.v1.ReactionService/ListReactions";
        path = "/tokuly.engagement.v1.ReactionService/ListReactions";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.engagement.v1.ListReactionsRequest";
        responseType = "tokuly.engagement.v1.ListReactionsResponse";
        deprecated = false;
      };
      "RemoveReaction" = {
        camelName = "removeReaction";
        fullName = "tokuly.engagement.v1.ReactionService/RemoveReaction";
        path = "/tokuly.engagement.v1.ReactionService/RemoveReaction";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.engagement.v1.RemoveReactionRequest";
        responseType = "tokuly.engagement.v1.RemoveReactionResponse";
        deprecated = false;
      };
      "SetReaction" = {
        camelName = "setReaction";
        fullName = "tokuly.engagement.v1.ReactionService/SetReaction";
        path = "/tokuly.engagement.v1.ReactionService/SetReaction";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.engagement.v1.SetReactionRequest";
        responseType = "tokuly.engagement.v1.SetReactionResponse";
        deprecated = false;
      };
      "UpdateReactionSettings" = {
        camelName = "updateReactionSettings";
        fullName = "tokuly.engagement.v1.ReactionService/UpdateReactionSettings";
        path = "/tokuly.engagement.v1.ReactionService/UpdateReactionSettings";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.engagement.v1.UpdateReactionSettingsRequest";
        responseType = "tokuly.engagement.v1.UpdateReactionSettingsResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.engagement.v1.ReportService" = {
    domain = "engagement";
    version = "v1";
    methods = {
      "CreateReport" = {
        camelName = "createReport";
        fullName = "tokuly.engagement.v1.ReportService/CreateReport";
        path = "/tokuly.engagement.v1.ReportService/CreateReport";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.engagement.v1.CreateReportRequest";
        responseType = "tokuly.engagement.v1.CreateReportResponse";
        deprecated = false;
      };
      "ListMyReports" = {
        camelName = "listMyReports";
        fullName = "tokuly.engagement.v1.ReportService/ListMyReports";
        path = "/tokuly.engagement.v1.ReportService/ListMyReports";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.engagement.v1.ListMyReportsRequest";
        responseType = "tokuly.engagement.v1.ListMyReportsResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.federation.v1.FederationAdminService" = {
    domain = "federation";
    version = "v1";
    methods = {
      "ListInstanceActions" = {
        camelName = "listInstanceActions";
        fullName = "tokuly.federation.v1.FederationAdminService/ListInstanceActions";
        path = "/tokuly.federation.v1.FederationAdminService/ListInstanceActions";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.federation.v1.ListInstanceActionsRequest";
        responseType = "tokuly.federation.v1.ListInstanceActionsResponse";
        deprecated = false;
      };
      "ListInstances" = {
        camelName = "listInstances";
        fullName = "tokuly.federation.v1.FederationAdminService/ListInstances";
        path = "/tokuly.federation.v1.FederationAdminService/ListInstances";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.federation.v1.ListInstancesRequest";
        responseType = "tokuly.federation.v1.ListInstancesResponse";
        deprecated = false;
      };
      "SetInstancePolicy" = {
        camelName = "setInstancePolicy";
        fullName = "tokuly.federation.v1.FederationAdminService/SetInstancePolicy";
        path = "/tokuly.federation.v1.FederationAdminService/SetInstancePolicy";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.federation.v1.SetInstancePolicyRequest";
        responseType = "tokuly.federation.v1.SetInstancePolicyResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.federation.v1.FederationService" = {
    domain = "federation";
    version = "v1";
    methods = {
      "BlockRemoteAccount" = {
        camelName = "blockRemoteAccount";
        fullName = "tokuly.federation.v1.FederationService/BlockRemoteAccount";
        path = "/tokuly.federation.v1.FederationService/BlockRemoteAccount";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.federation.v1.BlockRemoteAccountRequest";
        responseType = "tokuly.federation.v1.BlockRemoteAccountResponse";
        deprecated = false;
      };
      "FollowRemoteAccount" = {
        camelName = "followRemoteAccount";
        fullName = "tokuly.federation.v1.FederationService/FollowRemoteAccount";
        path = "/tokuly.federation.v1.FederationService/FollowRemoteAccount";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.federation.v1.FollowRemoteAccountRequest";
        responseType = "tokuly.federation.v1.FollowRemoteAccountResponse";
        deprecated = false;
      };
      "GetFederationSettings" = {
        camelName = "getFederationSettings";
        fullName = "tokuly.federation.v1.FederationService/GetFederationSettings";
        path = "/tokuly.federation.v1.FederationService/GetFederationSettings";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.federation.v1.GetFederationSettingsRequest";
        responseType = "tokuly.federation.v1.GetFederationSettingsResponse";
        deprecated = false;
      };
      "HideRemoteServer" = {
        camelName = "hideRemoteServer";
        fullName = "tokuly.federation.v1.FederationService/HideRemoteServer";
        path = "/tokuly.federation.v1.FederationService/HideRemoteServer";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.federation.v1.HideRemoteServerRequest";
        responseType = "tokuly.federation.v1.HideRemoteServerResponse";
        deprecated = false;
      };
      "ListHiddenRemoteServers" = {
        camelName = "listHiddenRemoteServers";
        fullName = "tokuly.federation.v1.FederationService/ListHiddenRemoteServers";
        path = "/tokuly.federation.v1.FederationService/ListHiddenRemoteServers";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.federation.v1.ListHiddenRemoteServersRequest";
        responseType = "tokuly.federation.v1.ListHiddenRemoteServersResponse";
        deprecated = false;
      };
      "ListRemoteFollowers" = {
        camelName = "listRemoteFollowers";
        fullName = "tokuly.federation.v1.FederationService/ListRemoteFollowers";
        path = "/tokuly.federation.v1.FederationService/ListRemoteFollowers";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.federation.v1.ListRemoteFollowersRequest";
        responseType = "tokuly.federation.v1.ListRemoteFollowersResponse";
        deprecated = false;
      };
      "ListRemoteFollowing" = {
        camelName = "listRemoteFollowing";
        fullName = "tokuly.federation.v1.FederationService/ListRemoteFollowing";
        path = "/tokuly.federation.v1.FederationService/ListRemoteFollowing";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.federation.v1.ListRemoteFollowingRequest";
        responseType = "tokuly.federation.v1.ListRemoteFollowingResponse";
        deprecated = false;
      };
      "LookUpRemoteAccount" = {
        camelName = "lookUpRemoteAccount";
        fullName = "tokuly.federation.v1.FederationService/LookUpRemoteAccount";
        path = "/tokuly.federation.v1.FederationService/LookUpRemoteAccount";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.federation.v1.LookUpRemoteAccountRequest";
        responseType = "tokuly.federation.v1.LookUpRemoteAccountResponse";
        deprecated = false;
      };
      "RemoveRemoteFollower" = {
        camelName = "removeRemoteFollower";
        fullName = "tokuly.federation.v1.FederationService/RemoveRemoteFollower";
        path = "/tokuly.federation.v1.FederationService/RemoveRemoteFollower";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.federation.v1.RemoveRemoteFollowerRequest";
        responseType = "tokuly.federation.v1.RemoveRemoteFollowerResponse";
        deprecated = false;
      };
      "RotateFederationKey" = {
        camelName = "rotateFederationKey";
        fullName = "tokuly.federation.v1.FederationService/RotateFederationKey";
        path = "/tokuly.federation.v1.FederationService/RotateFederationKey";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.federation.v1.RotateFederationKeyRequest";
        responseType = "tokuly.federation.v1.RotateFederationKeyResponse";
        deprecated = false;
      };
      "UnblockRemoteAccount" = {
        camelName = "unblockRemoteAccount";
        fullName = "tokuly.federation.v1.FederationService/UnblockRemoteAccount";
        path = "/tokuly.federation.v1.FederationService/UnblockRemoteAccount";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.federation.v1.UnblockRemoteAccountRequest";
        responseType = "tokuly.federation.v1.UnblockRemoteAccountResponse";
        deprecated = false;
      };
      "UnfollowRemoteAccount" = {
        camelName = "unfollowRemoteAccount";
        fullName = "tokuly.federation.v1.FederationService/UnfollowRemoteAccount";
        path = "/tokuly.federation.v1.FederationService/UnfollowRemoteAccount";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.federation.v1.UnfollowRemoteAccountRequest";
        responseType = "tokuly.federation.v1.UnfollowRemoteAccountResponse";
        deprecated = false;
      };
      "UnhideRemoteServer" = {
        camelName = "unhideRemoteServer";
        fullName = "tokuly.federation.v1.FederationService/UnhideRemoteServer";
        path = "/tokuly.federation.v1.FederationService/UnhideRemoteServer";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.federation.v1.UnhideRemoteServerRequest";
        responseType = "tokuly.federation.v1.UnhideRemoteServerResponse";
        deprecated = false;
      };
      "UpdateFederationSettings" = {
        camelName = "updateFederationSettings";
        fullName = "tokuly.federation.v1.FederationService/UpdateFederationSettings";
        path = "/tokuly.federation.v1.FederationService/UpdateFederationSettings";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.federation.v1.UpdateFederationSettingsRequest";
        responseType = "tokuly.federation.v1.UpdateFederationSettingsResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.feed.v1.ActivityService" = {
    domain = "feed";
    version = "v1";
    methods = {
      "ClearActivity" = {
        camelName = "clearActivity";
        fullName = "tokuly.feed.v1.ActivityService/ClearActivity";
        path = "/tokuly.feed.v1.ActivityService/ClearActivity";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.feed.v1.ClearActivityRequest";
        responseType = "tokuly.feed.v1.ClearActivityResponse";
        deprecated = false;
      };
      "DeleteActivity" = {
        camelName = "deleteActivity";
        fullName = "tokuly.feed.v1.ActivityService/DeleteActivity";
        path = "/tokuly.feed.v1.ActivityService/DeleteActivity";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.feed.v1.DeleteActivityRequest";
        responseType = "tokuly.feed.v1.DeleteActivityResponse";
        deprecated = false;
      };
      "GetActivityPreferences" = {
        camelName = "getActivityPreferences";
        fullName = "tokuly.feed.v1.ActivityService/GetActivityPreferences";
        path = "/tokuly.feed.v1.ActivityService/GetActivityPreferences";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.feed.v1.GetActivityPreferencesRequest";
        responseType = "tokuly.feed.v1.GetActivityPreferencesResponse";
        deprecated = false;
      };
      "ListFriendsActivity" = {
        camelName = "listFriendsActivity";
        fullName = "tokuly.feed.v1.ActivityService/ListFriendsActivity";
        path = "/tokuly.feed.v1.ActivityService/ListFriendsActivity";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.feed.v1.ListFriendsActivityRequest";
        responseType = "tokuly.feed.v1.ListFriendsActivityResponse";
        deprecated = false;
      };
      "ListMyActivity" = {
        camelName = "listMyActivity";
        fullName = "tokuly.feed.v1.ActivityService/ListMyActivity";
        path = "/tokuly.feed.v1.ActivityService/ListMyActivity";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.feed.v1.ListMyActivityRequest";
        responseType = "tokuly.feed.v1.ListMyActivityResponse";
        deprecated = false;
      };
      "ListUserActivity" = {
        camelName = "listUserActivity";
        fullName = "tokuly.feed.v1.ActivityService/ListUserActivity";
        path = "/tokuly.feed.v1.ActivityService/ListUserActivity";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.feed.v1.ListUserActivityRequest";
        responseType = "tokuly.feed.v1.ListUserActivityResponse";
        deprecated = false;
      };
      "SetActivityKindVisibility" = {
        camelName = "setActivityKindVisibility";
        fullName = "tokuly.feed.v1.ActivityService/SetActivityKindVisibility";
        path = "/tokuly.feed.v1.ActivityService/SetActivityKindVisibility";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.feed.v1.SetActivityKindVisibilityRequest";
        responseType = "tokuly.feed.v1.SetActivityKindVisibilityResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.feed.v1.HomeFeedService" = {
    domain = "feed";
    version = "v1";
    methods = {
      "ListHomeFeed" = {
        camelName = "listHomeFeed";
        fullName = "tokuly.feed.v1.HomeFeedService/ListHomeFeed";
        path = "/tokuly.feed.v1.HomeFeedService/ListHomeFeed";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.feed.v1.ListHomeFeedRequest";
        responseType = "tokuly.feed.v1.ListHomeFeedResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.feed.v1.MapStoryService" = {
    domain = "feed";
    version = "v1";
    methods = {
      "GetMapStoryTray" = {
        camelName = "getMapStoryTray";
        fullName = "tokuly.feed.v1.MapStoryService/GetMapStoryTray";
        path = "/tokuly.feed.v1.MapStoryService/GetMapStoryTray";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.feed.v1.GetMapStoryTrayRequest";
        responseType = "tokuly.feed.v1.GetMapStoryTrayResponse";
        deprecated = false;
      };
      "ListMapStories" = {
        camelName = "listMapStories";
        fullName = "tokuly.feed.v1.MapStoryService/ListMapStories";
        path = "/tokuly.feed.v1.MapStoryService/ListMapStories";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.feed.v1.ListMapStoriesRequest";
        responseType = "tokuly.feed.v1.ListMapStoriesResponse";
        deprecated = false;
      };
      "MarkMapStorySeen" = {
        camelName = "markMapStorySeen";
        fullName = "tokuly.feed.v1.MapStoryService/MarkMapStorySeen";
        path = "/tokuly.feed.v1.MapStoryService/MarkMapStorySeen";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.feed.v1.MarkMapStorySeenRequest";
        responseType = "tokuly.feed.v1.MarkMapStorySeenResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.feed.v1.NewsAdminService" = {
    domain = "feed";
    version = "v1";
    methods = {
      "CreateNewsSource" = {
        camelName = "createNewsSource";
        fullName = "tokuly.feed.v1.NewsAdminService/CreateNewsSource";
        path = "/tokuly.feed.v1.NewsAdminService/CreateNewsSource";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.feed.v1.CreateNewsSourceRequest";
        responseType = "tokuly.feed.v1.CreateNewsSourceResponse";
        deprecated = false;
      };
      "DeleteNewsSource" = {
        camelName = "deleteNewsSource";
        fullName = "tokuly.feed.v1.NewsAdminService/DeleteNewsSource";
        path = "/tokuly.feed.v1.NewsAdminService/DeleteNewsSource";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.feed.v1.DeleteNewsSourceRequest";
        responseType = "tokuly.feed.v1.DeleteNewsSourceResponse";
        deprecated = false;
      };
      "ListManagedNewsSources" = {
        camelName = "listManagedNewsSources";
        fullName = "tokuly.feed.v1.NewsAdminService/ListManagedNewsSources";
        path = "/tokuly.feed.v1.NewsAdminService/ListManagedNewsSources";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.feed.v1.ListManagedNewsSourcesRequest";
        responseType = "tokuly.feed.v1.ListManagedNewsSourcesResponse";
        deprecated = false;
      };
      "RefreshNewsSources" = {
        camelName = "refreshNewsSources";
        fullName = "tokuly.feed.v1.NewsAdminService/RefreshNewsSources";
        path = "/tokuly.feed.v1.NewsAdminService/RefreshNewsSources";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.feed.v1.RefreshNewsSourcesRequest";
        responseType = "tokuly.feed.v1.RefreshNewsSourcesResponse";
        deprecated = false;
      };
      "RemoveNewsArticle" = {
        camelName = "removeNewsArticle";
        fullName = "tokuly.feed.v1.NewsAdminService/RemoveNewsArticle";
        path = "/tokuly.feed.v1.NewsAdminService/RemoveNewsArticle";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.feed.v1.RemoveNewsArticleRequest";
        responseType = "tokuly.feed.v1.RemoveNewsArticleResponse";
        deprecated = false;
      };
      "UpdateNewsSource" = {
        camelName = "updateNewsSource";
        fullName = "tokuly.feed.v1.NewsAdminService/UpdateNewsSource";
        path = "/tokuly.feed.v1.NewsAdminService/UpdateNewsSource";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.feed.v1.UpdateNewsSourceRequest";
        responseType = "tokuly.feed.v1.UpdateNewsSourceResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.feed.v1.NewsService" = {
    domain = "feed";
    version = "v1";
    methods = {
      "GetNewsArticle" = {
        camelName = "getNewsArticle";
        fullName = "tokuly.feed.v1.NewsService/GetNewsArticle";
        path = "/tokuly.feed.v1.NewsService/GetNewsArticle";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.feed.v1.GetNewsArticleRequest";
        responseType = "tokuly.feed.v1.GetNewsArticleResponse";
        deprecated = false;
      };
      "GetNewsTrainingConsent" = {
        camelName = "getNewsTrainingConsent";
        fullName = "tokuly.feed.v1.NewsService/GetNewsTrainingConsent";
        path = "/tokuly.feed.v1.NewsService/GetNewsTrainingConsent";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.feed.v1.GetNewsTrainingConsentRequest";
        responseType = "tokuly.feed.v1.GetNewsTrainingConsentResponse";
        deprecated = false;
      };
      "ListNews" = {
        camelName = "listNews";
        fullName = "tokuly.feed.v1.NewsService/ListNews";
        path = "/tokuly.feed.v1.NewsService/ListNews";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.feed.v1.ListNewsRequest";
        responseType = "tokuly.feed.v1.ListNewsResponse";
        deprecated = false;
      };
      "ListNewsSources" = {
        camelName = "listNewsSources";
        fullName = "tokuly.feed.v1.NewsService/ListNewsSources";
        path = "/tokuly.feed.v1.NewsService/ListNewsSources";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.feed.v1.ListNewsSourcesRequest";
        responseType = "tokuly.feed.v1.ListNewsSourcesResponse";
        deprecated = false;
      };
      "ListNewsTags" = {
        camelName = "listNewsTags";
        fullName = "tokuly.feed.v1.NewsService/ListNewsTags";
        path = "/tokuly.feed.v1.NewsService/ListNewsTags";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.feed.v1.ListNewsTagsRequest";
        responseType = "tokuly.feed.v1.ListNewsTagsResponse";
        deprecated = false;
      };
      "RecordNewsClick" = {
        camelName = "recordNewsClick";
        fullName = "tokuly.feed.v1.NewsService/RecordNewsClick";
        path = "/tokuly.feed.v1.NewsService/RecordNewsClick";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.feed.v1.RecordNewsClickRequest";
        responseType = "tokuly.feed.v1.RecordNewsClickResponse";
        deprecated = false;
      };
      "ResetNewsInterests" = {
        camelName = "resetNewsInterests";
        fullName = "tokuly.feed.v1.NewsService/ResetNewsInterests";
        path = "/tokuly.feed.v1.NewsService/ResetNewsInterests";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.feed.v1.ResetNewsInterestsRequest";
        responseType = "tokuly.feed.v1.ResetNewsInterestsResponse";
        deprecated = false;
      };
      "SendNewsFeedback" = {
        camelName = "sendNewsFeedback";
        fullName = "tokuly.feed.v1.NewsService/SendNewsFeedback";
        path = "/tokuly.feed.v1.NewsService/SendNewsFeedback";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.feed.v1.SendNewsFeedbackRequest";
        responseType = "tokuly.feed.v1.SendNewsFeedbackResponse";
        deprecated = false;
      };
      "SetNewsTrainingConsent" = {
        camelName = "setNewsTrainingConsent";
        fullName = "tokuly.feed.v1.NewsService/SetNewsTrainingConsent";
        path = "/tokuly.feed.v1.NewsService/SetNewsTrainingConsent";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.feed.v1.SetNewsTrainingConsentRequest";
        responseType = "tokuly.feed.v1.SetNewsTrainingConsentResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.feed.v1.RecapService" = {
    domain = "feed";
    version = "v1";
    methods = {
      "GetRecap" = {
        camelName = "getRecap";
        fullName = "tokuly.feed.v1.RecapService/GetRecap";
        path = "/tokuly.feed.v1.RecapService/GetRecap";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.feed.v1.GetRecapRequest";
        responseType = "tokuly.feed.v1.GetRecapResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.geo.v1.FootprintService" = {
    domain = "geo";
    version = "v1";
    methods = {
      "GetCells" = {
        camelName = "getCells";
        fullName = "tokuly.geo.v1.FootprintService/GetCells";
        path = "/tokuly.geo.v1.FootprintService/GetCells";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.geo.v1.GetCellsRequest";
        responseType = "tokuly.geo.v1.GetCellsResponse";
        deprecated = false;
      };
      "GetLeaderboard" = {
        camelName = "getLeaderboard";
        fullName = "tokuly.geo.v1.FootprintService/GetLeaderboard";
        path = "/tokuly.geo.v1.FootprintService/GetLeaderboard";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.geo.v1.GetLeaderboardRequest";
        responseType = "tokuly.geo.v1.GetLeaderboardResponse";
        deprecated = false;
      };
      "GetRecap" = {
        camelName = "getRecap";
        fullName = "tokuly.geo.v1.FootprintService/GetRecap";
        path = "/tokuly.geo.v1.FootprintService/GetRecap";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.geo.v1.GetRecapRequest";
        responseType = "tokuly.geo.v1.GetRecapResponse";
        deprecated = false;
      };
      "GetStats" = {
        camelName = "getStats";
        fullName = "tokuly.geo.v1.FootprintService/GetStats";
        path = "/tokuly.geo.v1.FootprintService/GetStats";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.geo.v1.GetFootprintStatsRequest";
        responseType = "tokuly.geo.v1.GetFootprintStatsResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.geo.v1.HistoryService" = {
    domain = "geo";
    version = "v1";
    methods = {
      "DeleteHistory" = {
        camelName = "deleteHistory";
        fullName = "tokuly.geo.v1.HistoryService/DeleteHistory";
        path = "/tokuly.geo.v1.HistoryService/DeleteHistory";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.geo.v1.DeleteHistoryRequest";
        responseType = "tokuly.geo.v1.DeleteHistoryResponse";
        deprecated = false;
      };
      "GetDay" = {
        camelName = "getDay";
        fullName = "tokuly.geo.v1.HistoryService/GetDay";
        path = "/tokuly.geo.v1.HistoryService/GetDay";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.geo.v1.GetDayRequest";
        responseType = "tokuly.geo.v1.GetDayResponse";
        deprecated = false;
      };
      "GetRoute" = {
        camelName = "getRoute";
        fullName = "tokuly.geo.v1.HistoryService/GetRoute";
        path = "/tokuly.geo.v1.HistoryService/GetRoute";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.geo.v1.GetRouteRequest";
        responseType = "tokuly.geo.v1.GetRouteResponse";
        deprecated = false;
      };
      "GetStats" = {
        camelName = "getStats";
        fullName = "tokuly.geo.v1.HistoryService/GetStats";
        path = "/tokuly.geo.v1.HistoryService/GetStats";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.geo.v1.GetStatsRequest";
        responseType = "tokuly.geo.v1.GetStatsResponse";
        deprecated = false;
      };
      "ListActiveDays" = {
        camelName = "listActiveDays";
        fullName = "tokuly.geo.v1.HistoryService/ListActiveDays";
        path = "/tokuly.geo.v1.HistoryService/ListActiveDays";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.geo.v1.ListActiveDaysRequest";
        responseType = "tokuly.geo.v1.ListActiveDaysResponse";
        deprecated = false;
      };
      "ListNights" = {
        camelName = "listNights";
        fullName = "tokuly.geo.v1.HistoryService/ListNights";
        path = "/tokuly.geo.v1.HistoryService/ListNights";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.geo.v1.ListNightsRequest";
        responseType = "tokuly.geo.v1.ListNightsResponse";
        deprecated = false;
      };
      "ListVisits" = {
        camelName = "listVisits";
        fullName = "tokuly.geo.v1.HistoryService/ListVisits";
        path = "/tokuly.geo.v1.HistoryService/ListVisits";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.geo.v1.ListVisitsRequest";
        responseType = "tokuly.geo.v1.ListVisitsResponse";
        deprecated = false;
      };
      "SetDayMemo" = {
        camelName = "setDayMemo";
        fullName = "tokuly.geo.v1.HistoryService/SetDayMemo";
        path = "/tokuly.geo.v1.HistoryService/SetDayMemo";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.geo.v1.SetDayMemoRequest";
        responseType = "tokuly.geo.v1.SetDayMemoResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.geo.v1.ImportService" = {
    domain = "geo";
    version = "v1";
    methods = {
      "CancelImport" = {
        camelName = "cancelImport";
        fullName = "tokuly.geo.v1.ImportService/CancelImport";
        path = "/tokuly.geo.v1.ImportService/CancelImport";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.geo.v1.CancelImportRequest";
        responseType = "tokuly.geo.v1.CancelImportResponse";
        deprecated = false;
      };
      "GetImport" = {
        camelName = "getImport";
        fullName = "tokuly.geo.v1.ImportService/GetImport";
        path = "/tokuly.geo.v1.ImportService/GetImport";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.geo.v1.GetImportRequest";
        responseType = "tokuly.geo.v1.GetImportResponse";
        deprecated = false;
      };
      "ListImports" = {
        camelName = "listImports";
        fullName = "tokuly.geo.v1.ImportService/ListImports";
        path = "/tokuly.geo.v1.ImportService/ListImports";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.geo.v1.ListImportsRequest";
        responseType = "tokuly.geo.v1.ListImportsResponse";
        deprecated = false;
      };
      "SetImportShared" = {
        camelName = "setImportShared";
        fullName = "tokuly.geo.v1.ImportService/SetImportShared";
        path = "/tokuly.geo.v1.ImportService/SetImportShared";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.geo.v1.SetImportSharedRequest";
        responseType = "tokuly.geo.v1.SetImportSharedResponse";
        deprecated = false;
      };
      "StartImport" = {
        camelName = "startImport";
        fullName = "tokuly.geo.v1.ImportService/StartImport";
        path = "/tokuly.geo.v1.ImportService/StartImport";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.geo.v1.StartImportRequest";
        responseType = "tokuly.geo.v1.StartImportResponse";
        deprecated = false;
      };
      "UndoImport" = {
        camelName = "undoImport";
        fullName = "tokuly.geo.v1.ImportService/UndoImport";
        path = "/tokuly.geo.v1.ImportService/UndoImport";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.geo.v1.UndoImportRequest";
        responseType = "tokuly.geo.v1.UndoImportResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.geo.v1.LocationService" = {
    domain = "geo";
    version = "v1";
    methods = {
      "CreateLiveShare" = {
        camelName = "createLiveShare";
        fullName = "tokuly.geo.v1.LocationService/CreateLiveShare";
        path = "/tokuly.geo.v1.LocationService/CreateLiveShare";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.geo.v1.CreateLiveShareRequest";
        responseType = "tokuly.geo.v1.CreateLiveShareResponse";
        deprecated = false;
      };
      "GetGhostSettings" = {
        camelName = "getGhostSettings";
        fullName = "tokuly.geo.v1.LocationService/GetGhostSettings";
        path = "/tokuly.geo.v1.LocationService/GetGhostSettings";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.geo.v1.GetGhostSettingsRequest";
        responseType = "tokuly.geo.v1.GetGhostSettingsResponse";
        deprecated = false;
      };
      "GetLiveShare" = {
        camelName = "getLiveShare";
        fullName = "tokuly.geo.v1.LocationService/GetLiveShare";
        path = "/tokuly.geo.v1.LocationService/GetLiveShare";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.geo.v1.GetLiveShareRequest";
        responseType = "tokuly.geo.v1.GetLiveShareResponse";
        deprecated = false;
      };
      "GetMyLocation" = {
        camelName = "getMyLocation";
        fullName = "tokuly.geo.v1.LocationService/GetMyLocation";
        path = "/tokuly.geo.v1.LocationService/GetMyLocation";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.geo.v1.GetMyLocationRequest";
        responseType = "tokuly.geo.v1.GetMyLocationResponse";
        deprecated = false;
      };
      "ListFriendLocations" = {
        camelName = "listFriendLocations";
        fullName = "tokuly.geo.v1.LocationService/ListFriendLocations";
        path = "/tokuly.geo.v1.LocationService/ListFriendLocations";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.geo.v1.ListFriendLocationsRequest";
        responseType = "tokuly.geo.v1.ListFriendLocationsResponse";
        deprecated = false;
      };
      "ListGatherings" = {
        camelName = "listGatherings";
        fullName = "tokuly.geo.v1.LocationService/ListGatherings";
        path = "/tokuly.geo.v1.LocationService/ListGatherings";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.geo.v1.ListGatheringsRequest";
        responseType = "tokuly.geo.v1.ListGatheringsResponse";
        deprecated = false;
      };
      "ListLiveShares" = {
        camelName = "listLiveShares";
        fullName = "tokuly.geo.v1.LocationService/ListLiveShares";
        path = "/tokuly.geo.v1.LocationService/ListLiveShares";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.geo.v1.ListLiveSharesRequest";
        responseType = "tokuly.geo.v1.ListLiveSharesResponse";
        deprecated = false;
      };
      "ReportLocations" = {
        camelName = "reportLocations";
        fullName = "tokuly.geo.v1.LocationService/ReportLocations";
        path = "/tokuly.geo.v1.LocationService/ReportLocations";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.geo.v1.ReportLocationsRequest";
        responseType = "tokuly.geo.v1.ReportLocationsResponse";
        deprecated = false;
      };
      "RevokeLiveShare" = {
        camelName = "revokeLiveShare";
        fullName = "tokuly.geo.v1.LocationService/RevokeLiveShare";
        path = "/tokuly.geo.v1.LocationService/RevokeLiveShare";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.geo.v1.RevokeLiveShareRequest";
        responseType = "tokuly.geo.v1.RevokeLiveShareResponse";
        deprecated = false;
      };
      "SetGhostMode" = {
        camelName = "setGhostMode";
        fullName = "tokuly.geo.v1.LocationService/SetGhostMode";
        path = "/tokuly.geo.v1.LocationService/SetGhostMode";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.geo.v1.SetGhostModeRequest";
        responseType = "tokuly.geo.v1.SetGhostModeResponse";
        deprecated = false;
      };
      "StopSharing" = {
        camelName = "stopSharing";
        fullName = "tokuly.geo.v1.LocationService/StopSharing";
        path = "/tokuly.geo.v1.LocationService/StopSharing";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.geo.v1.StopSharingRequest";
        responseType = "tokuly.geo.v1.StopSharingResponse";
        deprecated = false;
      };
      "WatchFriendLocations" = {
        camelName = "watchFriendLocations";
        fullName = "tokuly.geo.v1.LocationService/WatchFriendLocations";
        path = "/tokuly.geo.v1.LocationService/WatchFriendLocations";
        kind = "server_streaming";
        clientStreaming = false;
        serverStreaming = true;
        requestType = "tokuly.geo.v1.WatchFriendLocationsRequest";
        responseType = "tokuly.geo.v1.WatchFriendLocationsResponse";
        deprecated = false;
      };
      "WatchLiveShare" = {
        camelName = "watchLiveShare";
        fullName = "tokuly.geo.v1.LocationService/WatchLiveShare";
        path = "/tokuly.geo.v1.LocationService/WatchLiveShare";
        kind = "server_streaming";
        clientStreaming = false;
        serverStreaming = true;
        requestType = "tokuly.geo.v1.WatchLiveShareRequest";
        responseType = "tokuly.geo.v1.WatchLiveShareResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.geo.v1.PlaceService" = {
    domain = "geo";
    version = "v1";
    methods = {
      "CheckIn" = {
        camelName = "checkIn";
        fullName = "tokuly.geo.v1.PlaceService/CheckIn";
        path = "/tokuly.geo.v1.PlaceService/CheckIn";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.geo.v1.CheckInRequest";
        responseType = "tokuly.geo.v1.CheckInResponse";
        deprecated = false;
      };
      "CreatePlace" = {
        camelName = "createPlace";
        fullName = "tokuly.geo.v1.PlaceService/CreatePlace";
        path = "/tokuly.geo.v1.PlaceService/CreatePlace";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.geo.v1.CreatePlaceRequest";
        responseType = "tokuly.geo.v1.CreatePlaceResponse";
        deprecated = false;
      };
      "DeletePlace" = {
        camelName = "deletePlace";
        fullName = "tokuly.geo.v1.PlaceService/DeletePlace";
        path = "/tokuly.geo.v1.PlaceService/DeletePlace";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.geo.v1.DeletePlaceRequest";
        responseType = "tokuly.geo.v1.DeletePlaceResponse";
        deprecated = false;
      };
      "DismissPlaceSuggestion" = {
        camelName = "dismissPlaceSuggestion";
        fullName = "tokuly.geo.v1.PlaceService/DismissPlaceSuggestion";
        path = "/tokuly.geo.v1.PlaceService/DismissPlaceSuggestion";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.geo.v1.DismissPlaceSuggestionRequest";
        responseType = "tokuly.geo.v1.DismissPlaceSuggestionResponse";
        deprecated = false;
      };
      "GetPlace" = {
        camelName = "getPlace";
        fullName = "tokuly.geo.v1.PlaceService/GetPlace";
        path = "/tokuly.geo.v1.PlaceService/GetPlace";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.geo.v1.GetPlaceRequest";
        responseType = "tokuly.geo.v1.GetPlaceResponse";
        deprecated = false;
      };
      "ListMyPlaces" = {
        camelName = "listMyPlaces";
        fullName = "tokuly.geo.v1.PlaceService/ListMyPlaces";
        path = "/tokuly.geo.v1.PlaceService/ListMyPlaces";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.geo.v1.ListMyPlacesRequest";
        responseType = "tokuly.geo.v1.ListMyPlacesResponse";
        deprecated = false;
      };
      "ListPlaceSuggestions" = {
        camelName = "listPlaceSuggestions";
        fullName = "tokuly.geo.v1.PlaceService/ListPlaceSuggestions";
        path = "/tokuly.geo.v1.PlaceService/ListPlaceSuggestions";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.geo.v1.ListPlaceSuggestionsRequest";
        responseType = "tokuly.geo.v1.ListPlaceSuggestionsResponse";
        deprecated = false;
      };
      "ListSavedPlaces" = {
        camelName = "listSavedPlaces";
        fullName = "tokuly.geo.v1.PlaceService/ListSavedPlaces";
        path = "/tokuly.geo.v1.PlaceService/ListSavedPlaces";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.geo.v1.ListSavedPlacesRequest";
        responseType = "tokuly.geo.v1.ListSavedPlacesResponse";
        deprecated = false;
      };
      "ReverseGeocode" = {
        camelName = "reverseGeocode";
        fullName = "tokuly.geo.v1.PlaceService/ReverseGeocode";
        path = "/tokuly.geo.v1.PlaceService/ReverseGeocode";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.geo.v1.ReverseGeocodeRequest";
        responseType = "tokuly.geo.v1.ReverseGeocodeResponse";
        deprecated = false;
      };
      "SavePlace" = {
        camelName = "savePlace";
        fullName = "tokuly.geo.v1.PlaceService/SavePlace";
        path = "/tokuly.geo.v1.PlaceService/SavePlace";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.geo.v1.SavePlaceRequest";
        responseType = "tokuly.geo.v1.SavePlaceResponse";
        deprecated = false;
      };
      "SearchPlaces" = {
        camelName = "searchPlaces";
        fullName = "tokuly.geo.v1.PlaceService/SearchPlaces";
        path = "/tokuly.geo.v1.PlaceService/SearchPlaces";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.geo.v1.SearchPlacesRequest";
        responseType = "tokuly.geo.v1.SearchPlacesResponse";
        deprecated = false;
      };
      "UnsavePlace" = {
        camelName = "unsavePlace";
        fullName = "tokuly.geo.v1.PlaceService/UnsavePlace";
        path = "/tokuly.geo.v1.PlaceService/UnsavePlace";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.geo.v1.UnsavePlaceRequest";
        responseType = "tokuly.geo.v1.UnsavePlaceResponse";
        deprecated = false;
      };
      "UpdatePlace" = {
        camelName = "updatePlace";
        fullName = "tokuly.geo.v1.PlaceService/UpdatePlace";
        path = "/tokuly.geo.v1.PlaceService/UpdatePlace";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.geo.v1.UpdatePlaceRequest";
        responseType = "tokuly.geo.v1.UpdatePlaceResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.geo.v1.SafetyService" = {
    domain = "geo";
    version = "v1";
    methods = {
      "CreatePlaceAlert" = {
        camelName = "createPlaceAlert";
        fullName = "tokuly.geo.v1.SafetyService/CreatePlaceAlert";
        path = "/tokuly.geo.v1.SafetyService/CreatePlaceAlert";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.geo.v1.CreatePlaceAlertRequest";
        responseType = "tokuly.geo.v1.CreatePlaceAlertResponse";
        deprecated = false;
      };
      "DeletePlaceAlert" = {
        camelName = "deletePlaceAlert";
        fullName = "tokuly.geo.v1.SafetyService/DeletePlaceAlert";
        path = "/tokuly.geo.v1.SafetyService/DeletePlaceAlert";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.geo.v1.DeletePlaceAlertRequest";
        responseType = "tokuly.geo.v1.DeletePlaceAlertResponse";
        deprecated = false;
      };
      "GetActiveSos" = {
        camelName = "getActiveSos";
        fullName = "tokuly.geo.v1.SafetyService/GetActiveSos";
        path = "/tokuly.geo.v1.SafetyService/GetActiveSos";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.geo.v1.GetActiveSosRequest";
        responseType = "tokuly.geo.v1.GetActiveSosResponse";
        deprecated = false;
      };
      "ListPlaceAlerts" = {
        camelName = "listPlaceAlerts";
        fullName = "tokuly.geo.v1.SafetyService/ListPlaceAlerts";
        path = "/tokuly.geo.v1.SafetyService/ListPlaceAlerts";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.geo.v1.ListPlaceAlertsRequest";
        responseType = "tokuly.geo.v1.ListPlaceAlertsResponse";
        deprecated = false;
      };
      "ResolveSos" = {
        camelName = "resolveSos";
        fullName = "tokuly.geo.v1.SafetyService/ResolveSos";
        path = "/tokuly.geo.v1.SafetyService/ResolveSos";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.geo.v1.ResolveSosRequest";
        responseType = "tokuly.geo.v1.ResolveSosResponse";
        deprecated = false;
      };
      "RespondPlaceAlert" = {
        camelName = "respondPlaceAlert";
        fullName = "tokuly.geo.v1.SafetyService/RespondPlaceAlert";
        path = "/tokuly.geo.v1.SafetyService/RespondPlaceAlert";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.geo.v1.RespondPlaceAlertRequest";
        responseType = "tokuly.geo.v1.RespondPlaceAlertResponse";
        deprecated = false;
      };
      "TriggerSos" = {
        camelName = "triggerSos";
        fullName = "tokuly.geo.v1.SafetyService/TriggerSos";
        path = "/tokuly.geo.v1.SafetyService/TriggerSos";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.geo.v1.TriggerSosRequest";
        responseType = "tokuly.geo.v1.TriggerSosResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.geo.v1.TripService" = {
    domain = "geo";
    version = "v1";
    methods = {
      "EndTrip" = {
        camelName = "endTrip";
        fullName = "tokuly.geo.v1.TripService/EndTrip";
        path = "/tokuly.geo.v1.TripService/EndTrip";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.geo.v1.EndTripRequest";
        responseType = "tokuly.geo.v1.EndTripResponse";
        deprecated = false;
      };
      "GetDirections" = {
        camelName = "getDirections";
        fullName = "tokuly.geo.v1.TripService/GetDirections";
        path = "/tokuly.geo.v1.TripService/GetDirections";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.geo.v1.GetDirectionsRequest";
        responseType = "tokuly.geo.v1.GetDirectionsResponse";
        deprecated = false;
      };
      "GetTrip" = {
        camelName = "getTrip";
        fullName = "tokuly.geo.v1.TripService/GetTrip";
        path = "/tokuly.geo.v1.TripService/GetTrip";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.geo.v1.GetTripRequest";
        responseType = "tokuly.geo.v1.GetTripResponse";
        deprecated = false;
      };
      "ListActiveTrips" = {
        camelName = "listActiveTrips";
        fullName = "tokuly.geo.v1.TripService/ListActiveTrips";
        path = "/tokuly.geo.v1.TripService/ListActiveTrips";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.geo.v1.ListActiveTripsRequest";
        responseType = "tokuly.geo.v1.ListActiveTripsResponse";
        deprecated = false;
      };
      "StartTrip" = {
        camelName = "startTrip";
        fullName = "tokuly.geo.v1.TripService/StartTrip";
        path = "/tokuly.geo.v1.TripService/StartTrip";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.geo.v1.StartTripRequest";
        responseType = "tokuly.geo.v1.StartTripResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.identity.v1.AccountService" = {
    domain = "identity";
    version = "v1";
    methods = {
      "BeginConnection" = {
        camelName = "beginConnection";
        fullName = "tokuly.identity.v1.AccountService/BeginConnection";
        path = "/tokuly.identity.v1.AccountService/BeginConnection";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.identity.v1.BeginConnectionRequest";
        responseType = "tokuly.identity.v1.BeginConnectionResponse";
        deprecated = false;
      };
      "BeginTotpSetup" = {
        camelName = "beginTotpSetup";
        fullName = "tokuly.identity.v1.AccountService/BeginTotpSetup";
        path = "/tokuly.identity.v1.AccountService/BeginTotpSetup";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.identity.v1.BeginTotpSetupRequest";
        responseType = "tokuly.identity.v1.BeginTotpSetupResponse";
        deprecated = false;
      };
      "CancelAccountDeletion" = {
        camelName = "cancelAccountDeletion";
        fullName = "tokuly.identity.v1.AccountService/CancelAccountDeletion";
        path = "/tokuly.identity.v1.AccountService/CancelAccountDeletion";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.identity.v1.CancelAccountDeletionRequest";
        responseType = "tokuly.identity.v1.CancelAccountDeletionResponse";
        deprecated = false;
      };
      "ChangeEmail" = {
        camelName = "changeEmail";
        fullName = "tokuly.identity.v1.AccountService/ChangeEmail";
        path = "/tokuly.identity.v1.AccountService/ChangeEmail";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.identity.v1.ChangeEmailRequest";
        responseType = "tokuly.identity.v1.ChangeEmailResponse";
        deprecated = false;
      };
      "ChangePassword" = {
        camelName = "changePassword";
        fullName = "tokuly.identity.v1.AccountService/ChangePassword";
        path = "/tokuly.identity.v1.AccountService/ChangePassword";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.identity.v1.ChangePasswordRequest";
        responseType = "tokuly.identity.v1.ChangePasswordResponse";
        deprecated = false;
      };
      "DeleteConnection" = {
        camelName = "deleteConnection";
        fullName = "tokuly.identity.v1.AccountService/DeleteConnection";
        path = "/tokuly.identity.v1.AccountService/DeleteConnection";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.identity.v1.DeleteConnectionRequest";
        responseType = "tokuly.identity.v1.DeleteConnectionResponse";
        deprecated = false;
      };
      "DeletePasskey" = {
        camelName = "deletePasskey";
        fullName = "tokuly.identity.v1.AccountService/DeletePasskey";
        path = "/tokuly.identity.v1.AccountService/DeletePasskey";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.identity.v1.DeletePasskeyRequest";
        responseType = "tokuly.identity.v1.DeletePasskeyResponse";
        deprecated = false;
      };
      "DisableTotp" = {
        camelName = "disableTotp";
        fullName = "tokuly.identity.v1.AccountService/DisableTotp";
        path = "/tokuly.identity.v1.AccountService/DisableTotp";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.identity.v1.DisableTotpRequest";
        responseType = "tokuly.identity.v1.DisableTotpResponse";
        deprecated = false;
      };
      "EnableTotp" = {
        camelName = "enableTotp";
        fullName = "tokuly.identity.v1.AccountService/EnableTotp";
        path = "/tokuly.identity.v1.AccountService/EnableTotp";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.identity.v1.EnableTotpRequest";
        responseType = "tokuly.identity.v1.EnableTotpResponse";
        deprecated = false;
      };
      "FinishConnection" = {
        camelName = "finishConnection";
        fullName = "tokuly.identity.v1.AccountService/FinishConnection";
        path = "/tokuly.identity.v1.AccountService/FinishConnection";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.identity.v1.FinishConnectionRequest";
        responseType = "tokuly.identity.v1.FinishConnectionResponse";
        deprecated = false;
      };
      "GetMe" = {
        camelName = "getMe";
        fullName = "tokuly.identity.v1.AccountService/GetMe";
        path = "/tokuly.identity.v1.AccountService/GetMe";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.identity.v1.GetMeRequest";
        responseType = "tokuly.identity.v1.GetMeResponse";
        deprecated = false;
      };
      "GetSettings" = {
        camelName = "getSettings";
        fullName = "tokuly.identity.v1.AccountService/GetSettings";
        path = "/tokuly.identity.v1.AccountService/GetSettings";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.identity.v1.GetSettingsRequest";
        responseType = "tokuly.identity.v1.GetSettingsResponse";
        deprecated = false;
      };
      "ListConnections" = {
        camelName = "listConnections";
        fullName = "tokuly.identity.v1.AccountService/ListConnections";
        path = "/tokuly.identity.v1.AccountService/ListConnections";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.identity.v1.ListConnectionsRequest";
        responseType = "tokuly.identity.v1.ListConnectionsResponse";
        deprecated = false;
      };
      "ListDataExports" = {
        camelName = "listDataExports";
        fullName = "tokuly.identity.v1.AccountService/ListDataExports";
        path = "/tokuly.identity.v1.AccountService/ListDataExports";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.identity.v1.ListDataExportsRequest";
        responseType = "tokuly.identity.v1.ListDataExportsResponse";
        deprecated = false;
      };
      "ListPasskeys" = {
        camelName = "listPasskeys";
        fullName = "tokuly.identity.v1.AccountService/ListPasskeys";
        path = "/tokuly.identity.v1.AccountService/ListPasskeys";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.identity.v1.ListPasskeysRequest";
        responseType = "tokuly.identity.v1.ListPasskeysResponse";
        deprecated = false;
      };
      "ListSecurityEvents" = {
        camelName = "listSecurityEvents";
        fullName = "tokuly.identity.v1.AccountService/ListSecurityEvents";
        path = "/tokuly.identity.v1.AccountService/ListSecurityEvents";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.identity.v1.ListSecurityEventsRequest";
        responseType = "tokuly.identity.v1.ListSecurityEventsResponse";
        deprecated = false;
      };
      "ListSessions" = {
        camelName = "listSessions";
        fullName = "tokuly.identity.v1.AccountService/ListSessions";
        path = "/tokuly.identity.v1.AccountService/ListSessions";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.identity.v1.ListSessionsRequest";
        responseType = "tokuly.identity.v1.ListSessionsResponse";
        deprecated = false;
      };
      "PinSong" = {
        camelName = "pinSong";
        fullName = "tokuly.identity.v1.AccountService/PinSong";
        path = "/tokuly.identity.v1.AccountService/PinSong";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.identity.v1.PinSongRequest";
        responseType = "tokuly.identity.v1.PinSongResponse";
        deprecated = false;
      };
      "RecheckProfileLinks" = {
        camelName = "recheckProfileLinks";
        fullName = "tokuly.identity.v1.AccountService/RecheckProfileLinks";
        path = "/tokuly.identity.v1.AccountService/RecheckProfileLinks";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.identity.v1.RecheckProfileLinksRequest";
        responseType = "tokuly.identity.v1.RecheckProfileLinksResponse";
        deprecated = false;
      };
      "RequestAccountDeletion" = {
        camelName = "requestAccountDeletion";
        fullName = "tokuly.identity.v1.AccountService/RequestAccountDeletion";
        path = "/tokuly.identity.v1.AccountService/RequestAccountDeletion";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.identity.v1.RequestAccountDeletionRequest";
        responseType = "tokuly.identity.v1.RequestAccountDeletionResponse";
        deprecated = false;
      };
      "RequestDataExport" = {
        camelName = "requestDataExport";
        fullName = "tokuly.identity.v1.AccountService/RequestDataExport";
        path = "/tokuly.identity.v1.AccountService/RequestDataExport";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.identity.v1.RequestDataExportRequest";
        responseType = "tokuly.identity.v1.RequestDataExportResponse";
        deprecated = false;
      };
      "RevokeSession" = {
        camelName = "revokeSession";
        fullName = "tokuly.identity.v1.AccountService/RevokeSession";
        path = "/tokuly.identity.v1.AccountService/RevokeSession";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.identity.v1.RevokeSessionRequest";
        responseType = "tokuly.identity.v1.RevokeSessionResponse";
        deprecated = false;
      };
      "SetBirthdate" = {
        camelName = "setBirthdate";
        fullName = "tokuly.identity.v1.AccountService/SetBirthdate";
        path = "/tokuly.identity.v1.AccountService/SetBirthdate";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.identity.v1.SetBirthdateRequest";
        responseType = "tokuly.identity.v1.SetBirthdateResponse";
        deprecated = false;
      };
      "SetStatus" = {
        camelName = "setStatus";
        fullName = "tokuly.identity.v1.AccountService/SetStatus";
        path = "/tokuly.identity.v1.AccountService/SetStatus";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.identity.v1.SetStatusRequest";
        responseType = "tokuly.identity.v1.SetStatusResponse";
        deprecated = false;
      };
      "UpdateProfile" = {
        camelName = "updateProfile";
        fullName = "tokuly.identity.v1.AccountService/UpdateProfile";
        path = "/tokuly.identity.v1.AccountService/UpdateProfile";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.identity.v1.UpdateProfileRequest";
        responseType = "tokuly.identity.v1.UpdateProfileResponse";
        deprecated = false;
      };
      "UpdateProfileExtras" = {
        camelName = "updateProfileExtras";
        fullName = "tokuly.identity.v1.AccountService/UpdateProfileExtras";
        path = "/tokuly.identity.v1.AccountService/UpdateProfileExtras";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.identity.v1.UpdateProfileExtrasRequest";
        responseType = "tokuly.identity.v1.UpdateProfileExtrasResponse";
        deprecated = false;
      };
      "UpdateSettings" = {
        camelName = "updateSettings";
        fullName = "tokuly.identity.v1.AccountService/UpdateSettings";
        path = "/tokuly.identity.v1.AccountService/UpdateSettings";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.identity.v1.UpdateSettingsRequest";
        responseType = "tokuly.identity.v1.UpdateSettingsResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.identity.v1.AuthService" = {
    domain = "identity";
    version = "v1";
    methods = {
      "ApproveDeviceLogin" = {
        camelName = "approveDeviceLogin";
        fullName = "tokuly.identity.v1.AuthService/ApproveDeviceLogin";
        path = "/tokuly.identity.v1.AuthService/ApproveDeviceLogin";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.identity.v1.ApproveDeviceLoginRequest";
        responseType = "tokuly.identity.v1.ApproveDeviceLoginResponse";
        deprecated = false;
      };
      "BeginPasskeyRegistration" = {
        camelName = "beginPasskeyRegistration";
        fullName = "tokuly.identity.v1.AuthService/BeginPasskeyRegistration";
        path = "/tokuly.identity.v1.AuthService/BeginPasskeyRegistration";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.identity.v1.BeginPasskeyRegistrationRequest";
        responseType = "tokuly.identity.v1.BeginPasskeyRegistrationResponse";
        deprecated = false;
      };
      "BeginPasskeySignIn" = {
        camelName = "beginPasskeySignIn";
        fullName = "tokuly.identity.v1.AuthService/BeginPasskeySignIn";
        path = "/tokuly.identity.v1.AuthService/BeginPasskeySignIn";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.identity.v1.BeginPasskeySignInRequest";
        responseType = "tokuly.identity.v1.BeginPasskeySignInResponse";
        deprecated = false;
      };
      "CheckHandle" = {
        camelName = "checkHandle";
        fullName = "tokuly.identity.v1.AuthService/CheckHandle";
        path = "/tokuly.identity.v1.AuthService/CheckHandle";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.identity.v1.CheckHandleRequest";
        responseType = "tokuly.identity.v1.CheckHandleResponse";
        deprecated = false;
      };
      "CreateWebHandoff" = {
        camelName = "createWebHandoff";
        fullName = "tokuly.identity.v1.AuthService/CreateWebHandoff";
        path = "/tokuly.identity.v1.AuthService/CreateWebHandoff";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.identity.v1.CreateWebHandoffRequest";
        responseType = "tokuly.identity.v1.CreateWebHandoffResponse";
        deprecated = false;
      };
      "FinishPasskeyRegistration" = {
        camelName = "finishPasskeyRegistration";
        fullName = "tokuly.identity.v1.AuthService/FinishPasskeyRegistration";
        path = "/tokuly.identity.v1.AuthService/FinishPasskeyRegistration";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.identity.v1.FinishPasskeyRegistrationRequest";
        responseType = "tokuly.identity.v1.FinishPasskeyRegistrationResponse";
        deprecated = false;
      };
      "FinishPasskeySignIn" = {
        camelName = "finishPasskeySignIn";
        fullName = "tokuly.identity.v1.AuthService/FinishPasskeySignIn";
        path = "/tokuly.identity.v1.AuthService/FinishPasskeySignIn";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.identity.v1.FinishPasskeySignInRequest";
        responseType = "tokuly.identity.v1.AuthResponse";
        deprecated = false;
      };
      "GetAuthCapabilities" = {
        camelName = "getAuthCapabilities";
        fullName = "tokuly.identity.v1.AuthService/GetAuthCapabilities";
        path = "/tokuly.identity.v1.AuthService/GetAuthCapabilities";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.identity.v1.GetAuthCapabilitiesRequest";
        responseType = "tokuly.identity.v1.GetAuthCapabilitiesResponse";
        deprecated = false;
      };
      "GetDeviceLogin" = {
        camelName = "getDeviceLogin";
        fullName = "tokuly.identity.v1.AuthService/GetDeviceLogin";
        path = "/tokuly.identity.v1.AuthService/GetDeviceLogin";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.identity.v1.GetDeviceLoginRequest";
        responseType = "tokuly.identity.v1.GetDeviceLoginResponse";
        deprecated = false;
      };
      "ListDeviceAccounts" = {
        camelName = "listDeviceAccounts";
        fullName = "tokuly.identity.v1.AuthService/ListDeviceAccounts";
        path = "/tokuly.identity.v1.AuthService/ListDeviceAccounts";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.identity.v1.ListDeviceAccountsRequest";
        responseType = "tokuly.identity.v1.ListDeviceAccountsResponse";
        deprecated = false;
      };
      "PollDeviceLogin" = {
        camelName = "pollDeviceLogin";
        fullName = "tokuly.identity.v1.AuthService/PollDeviceLogin";
        path = "/tokuly.identity.v1.AuthService/PollDeviceLogin";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.identity.v1.PollDeviceLoginRequest";
        responseType = "tokuly.identity.v1.PollDeviceLoginResponse";
        deprecated = false;
      };
      "RefreshToken" = {
        camelName = "refreshToken";
        fullName = "tokuly.identity.v1.AuthService/RefreshToken";
        path = "/tokuly.identity.v1.AuthService/RefreshToken";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.identity.v1.RefreshTokenRequest";
        responseType = "tokuly.identity.v1.AuthResponse";
        deprecated = false;
      };
      "RemoveDeviceAccount" = {
        camelName = "removeDeviceAccount";
        fullName = "tokuly.identity.v1.AuthService/RemoveDeviceAccount";
        path = "/tokuly.identity.v1.AuthService/RemoveDeviceAccount";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.identity.v1.RemoveDeviceAccountRequest";
        responseType = "tokuly.identity.v1.RemoveDeviceAccountResponse";
        deprecated = false;
      };
      "RequestEmailVerification" = {
        camelName = "requestEmailVerification";
        fullName = "tokuly.identity.v1.AuthService/RequestEmailVerification";
        path = "/tokuly.identity.v1.AuthService/RequestEmailVerification";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.identity.v1.RequestEmailVerificationRequest";
        responseType = "tokuly.identity.v1.RequestEmailVerificationResponse";
        deprecated = false;
      };
      "RequestPasswordReset" = {
        camelName = "requestPasswordReset";
        fullName = "tokuly.identity.v1.AuthService/RequestPasswordReset";
        path = "/tokuly.identity.v1.AuthService/RequestPasswordReset";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.identity.v1.RequestPasswordResetRequest";
        responseType = "tokuly.identity.v1.RequestPasswordResetResponse";
        deprecated = false;
      };
      "ResetPassword" = {
        camelName = "resetPassword";
        fullName = "tokuly.identity.v1.AuthService/ResetPassword";
        path = "/tokuly.identity.v1.AuthService/ResetPassword";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.identity.v1.ResetPasswordRequest";
        responseType = "tokuly.identity.v1.ResetPasswordResponse";
        deprecated = false;
      };
      "SignIn" = {
        camelName = "signIn";
        fullName = "tokuly.identity.v1.AuthService/SignIn";
        path = "/tokuly.identity.v1.AuthService/SignIn";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.identity.v1.SignInRequest";
        responseType = "tokuly.identity.v1.AuthResponse";
        deprecated = false;
      };
      "SignOut" = {
        camelName = "signOut";
        fullName = "tokuly.identity.v1.AuthService/SignOut";
        path = "/tokuly.identity.v1.AuthService/SignOut";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.identity.v1.SignOutRequest";
        responseType = "tokuly.identity.v1.SignOutResponse";
        deprecated = false;
      };
      "SignUp" = {
        camelName = "signUp";
        fullName = "tokuly.identity.v1.AuthService/SignUp";
        path = "/tokuly.identity.v1.AuthService/SignUp";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.identity.v1.SignUpRequest";
        responseType = "tokuly.identity.v1.AuthResponse";
        deprecated = false;
      };
      "StartDeviceLogin" = {
        camelName = "startDeviceLogin";
        fullName = "tokuly.identity.v1.AuthService/StartDeviceLogin";
        path = "/tokuly.identity.v1.AuthService/StartDeviceLogin";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.identity.v1.StartDeviceLoginRequest";
        responseType = "tokuly.identity.v1.StartDeviceLoginResponse";
        deprecated = false;
      };
      "SwitchAccount" = {
        camelName = "switchAccount";
        fullName = "tokuly.identity.v1.AuthService/SwitchAccount";
        path = "/tokuly.identity.v1.AuthService/SwitchAccount";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.identity.v1.SwitchAccountRequest";
        responseType = "tokuly.identity.v1.AuthResponse";
        deprecated = false;
      };
      "VerifyEmail" = {
        camelName = "verifyEmail";
        fullName = "tokuly.identity.v1.AuthService/VerifyEmail";
        path = "/tokuly.identity.v1.AuthService/VerifyEmail";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.identity.v1.VerifyEmailRequest";
        responseType = "tokuly.identity.v1.VerifyEmailResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.identity.v1.ProfileService" = {
    domain = "identity";
    version = "v1";
    methods = {
      "BatchGetUsers" = {
        camelName = "batchGetUsers";
        fullName = "tokuly.identity.v1.ProfileService/BatchGetUsers";
        path = "/tokuly.identity.v1.ProfileService/BatchGetUsers";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.identity.v1.BatchGetUsersRequest";
        responseType = "tokuly.identity.v1.BatchGetUsersResponse";
        deprecated = false;
      };
      "GetProfile" = {
        camelName = "getProfile";
        fullName = "tokuly.identity.v1.ProfileService/GetProfile";
        path = "/tokuly.identity.v1.ProfileService/GetProfile";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.identity.v1.GetProfileRequest";
        responseType = "tokuly.identity.v1.GetProfileResponse";
        deprecated = false;
      };
      "GetProfileViews" = {
        camelName = "getProfileViews";
        fullName = "tokuly.identity.v1.ProfileService/GetProfileViews";
        path = "/tokuly.identity.v1.ProfileService/GetProfileViews";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.identity.v1.GetProfileViewsRequest";
        responseType = "tokuly.identity.v1.GetProfileViewsResponse";
        deprecated = false;
      };
      "ListProfilePrompts" = {
        camelName = "listProfilePrompts";
        fullName = "tokuly.identity.v1.ProfileService/ListProfilePrompts";
        path = "/tokuly.identity.v1.ProfileService/ListProfilePrompts";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.identity.v1.ListProfilePromptsRequest";
        responseType = "tokuly.identity.v1.ListProfilePromptsResponse";
        deprecated = false;
      };
      "RecordProfileView" = {
        camelName = "recordProfileView";
        fullName = "tokuly.identity.v1.ProfileService/RecordProfileView";
        path = "/tokuly.identity.v1.ProfileService/RecordProfileView";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.identity.v1.RecordProfileViewRequest";
        responseType = "tokuly.identity.v1.RecordProfileViewResponse";
        deprecated = false;
      };
      "SearchUsers" = {
        camelName = "searchUsers";
        fullName = "tokuly.identity.v1.ProfileService/SearchUsers";
        path = "/tokuly.identity.v1.ProfileService/SearchUsers";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.identity.v1.SearchUsersRequest";
        responseType = "tokuly.identity.v1.SearchUsersResponse";
        deprecated = false;
      };
      "SuggestProfileTags" = {
        camelName = "suggestProfileTags";
        fullName = "tokuly.identity.v1.ProfileService/SuggestProfileTags";
        path = "/tokuly.identity.v1.ProfileService/SuggestProfileTags";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.identity.v1.SuggestProfileTagsRequest";
        responseType = "tokuly.identity.v1.SuggestProfileTagsResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.live.v1.ClipService" = {
    domain = "live";
    version = "v1";
    methods = {
      "CreateClip" = {
        camelName = "createClip";
        fullName = "tokuly.live.v1.ClipService/CreateClip";
        path = "/tokuly.live.v1.ClipService/CreateClip";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.live.v1.CreateClipRequest";
        responseType = "tokuly.live.v1.CreateClipResponse";
        deprecated = false;
      };
      "DeleteClip" = {
        camelName = "deleteClip";
        fullName = "tokuly.live.v1.ClipService/DeleteClip";
        path = "/tokuly.live.v1.ClipService/DeleteClip";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.live.v1.DeleteClipRequest";
        responseType = "tokuly.live.v1.DeleteClipResponse";
        deprecated = false;
      };
      "GetClip" = {
        camelName = "getClip";
        fullName = "tokuly.live.v1.ClipService/GetClip";
        path = "/tokuly.live.v1.ClipService/GetClip";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.live.v1.GetClipRequest";
        responseType = "tokuly.live.v1.GetClipResponse";
        deprecated = false;
      };
      "ListClips" = {
        camelName = "listClips";
        fullName = "tokuly.live.v1.ClipService/ListClips";
        path = "/tokuly.live.v1.ClipService/ListClips";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.live.v1.ListClipsRequest";
        responseType = "tokuly.live.v1.ListClipsResponse";
        deprecated = false;
      };
      "UpdateClip" = {
        camelName = "updateClip";
        fullName = "tokuly.live.v1.ClipService/UpdateClip";
        path = "/tokuly.live.v1.ClipService/UpdateClip";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.live.v1.UpdateClipRequest";
        responseType = "tokuly.live.v1.UpdateClipResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.live.v1.LiveAnalyticsService" = {
    domain = "live";
    version = "v1";
    methods = {
      "GetRealtimeStats" = {
        camelName = "getRealtimeStats";
        fullName = "tokuly.live.v1.LiveAnalyticsService/GetRealtimeStats";
        path = "/tokuly.live.v1.LiveAnalyticsService/GetRealtimeStats";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.live.v1.GetRealtimeStatsRequest";
        responseType = "tokuly.live.v1.GetRealtimeStatsResponse";
        deprecated = false;
      };
      "GetStreamAnalytics" = {
        camelName = "getStreamAnalytics";
        fullName = "tokuly.live.v1.LiveAnalyticsService/GetStreamAnalytics";
        path = "/tokuly.live.v1.LiveAnalyticsService/GetStreamAnalytics";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.live.v1.GetStreamAnalyticsRequest";
        responseType = "tokuly.live.v1.GetStreamAnalyticsResponse";
        deprecated = false;
      };
      "ListStreamReports" = {
        camelName = "listStreamReports";
        fullName = "tokuly.live.v1.LiveAnalyticsService/ListStreamReports";
        path = "/tokuly.live.v1.LiveAnalyticsService/ListStreamReports";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.live.v1.ListStreamReportsRequest";
        responseType = "tokuly.live.v1.ListStreamReportsResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.live.v1.LiveChatService" = {
    domain = "live";
    version = "v1";
    methods = {
      "AddModerator" = {
        camelName = "addModerator";
        fullName = "tokuly.live.v1.LiveChatService/AddModerator";
        path = "/tokuly.live.v1.LiveChatService/AddModerator";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.live.v1.AddModeratorRequest";
        responseType = "tokuly.live.v1.AddModeratorResponse";
        deprecated = false;
      };
      "DeleteChatMessage" = {
        camelName = "deleteChatMessage";
        fullName = "tokuly.live.v1.LiveChatService/DeleteChatMessage";
        path = "/tokuly.live.v1.LiveChatService/DeleteChatMessage";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.live.v1.DeleteChatMessageRequest";
        responseType = "tokuly.live.v1.DeleteChatMessageResponse";
        deprecated = false;
      };
      "GetBannedWords" = {
        camelName = "getBannedWords";
        fullName = "tokuly.live.v1.LiveChatService/GetBannedWords";
        path = "/tokuly.live.v1.LiveChatService/GetBannedWords";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.live.v1.GetBannedWordsRequest";
        responseType = "tokuly.live.v1.GetBannedWordsResponse";
        deprecated = false;
      };
      "ListChatMessages" = {
        camelName = "listChatMessages";
        fullName = "tokuly.live.v1.LiveChatService/ListChatMessages";
        path = "/tokuly.live.v1.LiveChatService/ListChatMessages";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.live.v1.ListChatMessagesRequest";
        responseType = "tokuly.live.v1.ListChatMessagesResponse";
        deprecated = false;
      };
      "ListChatReplay" = {
        camelName = "listChatReplay";
        fullName = "tokuly.live.v1.LiveChatService/ListChatReplay";
        path = "/tokuly.live.v1.LiveChatService/ListChatReplay";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.live.v1.ListChatReplayRequest";
        responseType = "tokuly.live.v1.ListChatReplayResponse";
        deprecated = false;
      };
      "ListChatRestrictions" = {
        camelName = "listChatRestrictions";
        fullName = "tokuly.live.v1.LiveChatService/ListChatRestrictions";
        path = "/tokuly.live.v1.LiveChatService/ListChatRestrictions";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.live.v1.ListChatRestrictionsRequest";
        responseType = "tokuly.live.v1.ListChatRestrictionsResponse";
        deprecated = false;
      };
      "ListModerators" = {
        camelName = "listModerators";
        fullName = "tokuly.live.v1.LiveChatService/ListModerators";
        path = "/tokuly.live.v1.LiveChatService/ListModerators";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.live.v1.ListModeratorsRequest";
        responseType = "tokuly.live.v1.ListModeratorsResponse";
        deprecated = false;
      };
      "PinChatMessage" = {
        camelName = "pinChatMessage";
        fullName = "tokuly.live.v1.LiveChatService/PinChatMessage";
        path = "/tokuly.live.v1.LiveChatService/PinChatMessage";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.live.v1.PinChatMessageRequest";
        responseType = "tokuly.live.v1.PinChatMessageResponse";
        deprecated = false;
      };
      "RemoveModerator" = {
        camelName = "removeModerator";
        fullName = "tokuly.live.v1.LiveChatService/RemoveModerator";
        path = "/tokuly.live.v1.LiveChatService/RemoveModerator";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.live.v1.RemoveModeratorRequest";
        responseType = "tokuly.live.v1.RemoveModeratorResponse";
        deprecated = false;
      };
      "RestrictChatUser" = {
        camelName = "restrictChatUser";
        fullName = "tokuly.live.v1.LiveChatService/RestrictChatUser";
        path = "/tokuly.live.v1.LiveChatService/RestrictChatUser";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.live.v1.RestrictChatUserRequest";
        responseType = "tokuly.live.v1.RestrictChatUserResponse";
        deprecated = false;
      };
      "SendChatMessage" = {
        camelName = "sendChatMessage";
        fullName = "tokuly.live.v1.LiveChatService/SendChatMessage";
        path = "/tokuly.live.v1.LiveChatService/SendChatMessage";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.live.v1.SendChatMessageRequest";
        responseType = "tokuly.live.v1.SendChatMessageResponse";
        deprecated = false;
      };
      "SetBannedWords" = {
        camelName = "setBannedWords";
        fullName = "tokuly.live.v1.LiveChatService/SetBannedWords";
        path = "/tokuly.live.v1.LiveChatService/SetBannedWords";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.live.v1.SetBannedWordsRequest";
        responseType = "tokuly.live.v1.SetBannedWordsResponse";
        deprecated = false;
      };
      "UnpinChatMessage" = {
        camelName = "unpinChatMessage";
        fullName = "tokuly.live.v1.LiveChatService/UnpinChatMessage";
        path = "/tokuly.live.v1.LiveChatService/UnpinChatMessage";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.live.v1.UnpinChatMessageRequest";
        responseType = "tokuly.live.v1.UnpinChatMessageResponse";
        deprecated = false;
      };
      "UnrestrictChatUser" = {
        camelName = "unrestrictChatUser";
        fullName = "tokuly.live.v1.LiveChatService/UnrestrictChatUser";
        path = "/tokuly.live.v1.LiveChatService/UnrestrictChatUser";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.live.v1.UnrestrictChatUserRequest";
        responseType = "tokuly.live.v1.UnrestrictChatUserResponse";
        deprecated = false;
      };
      "UpdateChatSettings" = {
        camelName = "updateChatSettings";
        fullName = "tokuly.live.v1.LiveChatService/UpdateChatSettings";
        path = "/tokuly.live.v1.LiveChatService/UpdateChatSettings";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.live.v1.UpdateChatSettingsRequest";
        responseType = "tokuly.live.v1.UpdateChatSettingsResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.live.v1.LiveGiftService" = {
    domain = "live";
    version = "v1";
    methods = {
      "GetGiftTiers" = {
        camelName = "getGiftTiers";
        fullName = "tokuly.live.v1.LiveGiftService/GetGiftTiers";
        path = "/tokuly.live.v1.LiveGiftService/GetGiftTiers";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.live.v1.GetGiftTiersRequest";
        responseType = "tokuly.live.v1.GetGiftTiersResponse";
        deprecated = false;
      };
      "ListReceivedGifts" = {
        camelName = "listReceivedGifts";
        fullName = "tokuly.live.v1.LiveGiftService/ListReceivedGifts";
        path = "/tokuly.live.v1.LiveGiftService/ListReceivedGifts";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.live.v1.ListReceivedGiftsRequest";
        responseType = "tokuly.live.v1.ListReceivedGiftsResponse";
        deprecated = false;
      };
      "ListSentGifts" = {
        camelName = "listSentGifts";
        fullName = "tokuly.live.v1.LiveGiftService/ListSentGifts";
        path = "/tokuly.live.v1.LiveGiftService/ListSentGifts";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.live.v1.ListSentGiftsRequest";
        responseType = "tokuly.live.v1.ListSentGiftsResponse";
        deprecated = false;
      };
      "ListTopSupporters" = {
        camelName = "listTopSupporters";
        fullName = "tokuly.live.v1.LiveGiftService/ListTopSupporters";
        path = "/tokuly.live.v1.LiveGiftService/ListTopSupporters";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.live.v1.ListTopSupportersRequest";
        responseType = "tokuly.live.v1.ListTopSupportersResponse";
        deprecated = false;
      };
      "SendGift" = {
        camelName = "sendGift";
        fullName = "tokuly.live.v1.LiveGiftService/SendGift";
        path = "/tokuly.live.v1.LiveGiftService/SendGift";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.live.v1.SendGiftRequest";
        responseType = "tokuly.live.v1.SendGiftResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.live.v1.LivePollService" = {
    domain = "live";
    version = "v1";
    methods = {
      "CreatePoll" = {
        camelName = "createPoll";
        fullName = "tokuly.live.v1.LivePollService/CreatePoll";
        path = "/tokuly.live.v1.LivePollService/CreatePoll";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.live.v1.CreatePollRequest";
        responseType = "tokuly.live.v1.CreatePollResponse";
        deprecated = false;
      };
      "EndPoll" = {
        camelName = "endPoll";
        fullName = "tokuly.live.v1.LivePollService/EndPoll";
        path = "/tokuly.live.v1.LivePollService/EndPoll";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.live.v1.EndPollRequest";
        responseType = "tokuly.live.v1.EndPollResponse";
        deprecated = false;
      };
      "ListPolls" = {
        camelName = "listPolls";
        fullName = "tokuly.live.v1.LivePollService/ListPolls";
        path = "/tokuly.live.v1.LivePollService/ListPolls";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.live.v1.ListPollsRequest";
        responseType = "tokuly.live.v1.ListPollsResponse";
        deprecated = false;
      };
      "VotePoll" = {
        camelName = "votePoll";
        fullName = "tokuly.live.v1.LivePollService/VotePoll";
        path = "/tokuly.live.v1.LivePollService/VotePoll";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.live.v1.VotePollRequest";
        responseType = "tokuly.live.v1.VotePollResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.live.v1.LiveStreamService" = {
    domain = "live";
    version = "v1";
    methods = {
      "CreateStream" = {
        camelName = "createStream";
        fullName = "tokuly.live.v1.LiveStreamService/CreateStream";
        path = "/tokuly.live.v1.LiveStreamService/CreateStream";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.live.v1.CreateStreamRequest";
        responseType = "tokuly.live.v1.CreateStreamResponse";
        deprecated = false;
      };
      "DeleteStream" = {
        camelName = "deleteStream";
        fullName = "tokuly.live.v1.LiveStreamService/DeleteStream";
        path = "/tokuly.live.v1.LiveStreamService/DeleteStream";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.live.v1.DeleteStreamRequest";
        responseType = "tokuly.live.v1.DeleteStreamResponse";
        deprecated = false;
      };
      "EndStream" = {
        camelName = "endStream";
        fullName = "tokuly.live.v1.LiveStreamService/EndStream";
        path = "/tokuly.live.v1.LiveStreamService/EndStream";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.live.v1.EndStreamRequest";
        responseType = "tokuly.live.v1.EndStreamResponse";
        deprecated = false;
      };
      "GetIngestInfo" = {
        camelName = "getIngestInfo";
        fullName = "tokuly.live.v1.LiveStreamService/GetIngestInfo";
        path = "/tokuly.live.v1.LiveStreamService/GetIngestInfo";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.live.v1.GetIngestInfoRequest";
        responseType = "tokuly.live.v1.GetIngestInfoResponse";
        deprecated = false;
      };
      "GetRaidSettings" = {
        camelName = "getRaidSettings";
        fullName = "tokuly.live.v1.LiveStreamService/GetRaidSettings";
        path = "/tokuly.live.v1.LiveStreamService/GetRaidSettings";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.live.v1.GetRaidSettingsRequest";
        responseType = "tokuly.live.v1.GetRaidSettingsResponse";
        deprecated = false;
      };
      "GetStream" = {
        camelName = "getStream";
        fullName = "tokuly.live.v1.LiveStreamService/GetStream";
        path = "/tokuly.live.v1.LiveStreamService/GetStream";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.live.v1.GetStreamRequest";
        responseType = "tokuly.live.v1.GetStreamResponse";
        deprecated = false;
      };
      "ListChannelStreams" = {
        camelName = "listChannelStreams";
        fullName = "tokuly.live.v1.LiveStreamService/ListChannelStreams";
        path = "/tokuly.live.v1.LiveStreamService/ListChannelStreams";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.live.v1.ListChannelStreamsRequest";
        responseType = "tokuly.live.v1.ListChannelStreamsResponse";
        deprecated = false;
      };
      "ListFriendStreams" = {
        camelName = "listFriendStreams";
        fullName = "tokuly.live.v1.LiveStreamService/ListFriendStreams";
        path = "/tokuly.live.v1.LiveStreamService/ListFriendStreams";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.live.v1.ListFriendStreamsRequest";
        responseType = "tokuly.live.v1.ListFriendStreamsResponse";
        deprecated = false;
      };
      "ListLiveStreams" = {
        camelName = "listLiveStreams";
        fullName = "tokuly.live.v1.LiveStreamService/ListLiveStreams";
        path = "/tokuly.live.v1.LiveStreamService/ListLiveStreams";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.live.v1.ListLiveStreamsRequest";
        responseType = "tokuly.live.v1.ListLiveStreamsResponse";
        deprecated = false;
      };
      "ListSubscribedStreams" = {
        camelName = "listSubscribedStreams";
        fullName = "tokuly.live.v1.LiveStreamService/ListSubscribedStreams";
        path = "/tokuly.live.v1.LiveStreamService/ListSubscribedStreams";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.live.v1.ListSubscribedStreamsRequest";
        responseType = "tokuly.live.v1.ListSubscribedStreamsResponse";
        deprecated = false;
      };
      "ListUpcomingStreams" = {
        camelName = "listUpcomingStreams";
        fullName = "tokuly.live.v1.LiveStreamService/ListUpcomingStreams";
        path = "/tokuly.live.v1.LiveStreamService/ListUpcomingStreams";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.live.v1.ListUpcomingStreamsRequest";
        responseType = "tokuly.live.v1.ListUpcomingStreamsResponse";
        deprecated = false;
      };
      "ListViewers" = {
        camelName = "listViewers";
        fullName = "tokuly.live.v1.LiveStreamService/ListViewers";
        path = "/tokuly.live.v1.LiveStreamService/ListViewers";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.live.v1.ListViewersRequest";
        responseType = "tokuly.live.v1.ListViewersResponse";
        deprecated = false;
      };
      "RaidStream" = {
        camelName = "raidStream";
        fullName = "tokuly.live.v1.LiveStreamService/RaidStream";
        path = "/tokuly.live.v1.LiveStreamService/RaidStream";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.live.v1.RaidStreamRequest";
        responseType = "tokuly.live.v1.RaidStreamResponse";
        deprecated = false;
      };
      "ReportWatching" = {
        camelName = "reportWatching";
        fullName = "tokuly.live.v1.LiveStreamService/ReportWatching";
        path = "/tokuly.live.v1.LiveStreamService/ReportWatching";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.live.v1.ReportWatchingRequest";
        responseType = "tokuly.live.v1.ReportWatchingResponse";
        deprecated = false;
      };
      "RotateStreamKey" = {
        camelName = "rotateStreamKey";
        fullName = "tokuly.live.v1.LiveStreamService/RotateStreamKey";
        path = "/tokuly.live.v1.LiveStreamService/RotateStreamKey";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.live.v1.RotateStreamKeyRequest";
        responseType = "tokuly.live.v1.RotateStreamKeyResponse";
        deprecated = false;
      };
      "SetRaidSettings" = {
        camelName = "setRaidSettings";
        fullName = "tokuly.live.v1.LiveStreamService/SetRaidSettings";
        path = "/tokuly.live.v1.LiveStreamService/SetRaidSettings";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.live.v1.SetRaidSettingsRequest";
        responseType = "tokuly.live.v1.SetRaidSettingsResponse";
        deprecated = false;
      };
      "SetReminder" = {
        camelName = "setReminder";
        fullName = "tokuly.live.v1.LiveStreamService/SetReminder";
        path = "/tokuly.live.v1.LiveStreamService/SetReminder";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.live.v1.SetReminderRequest";
        responseType = "tokuly.live.v1.SetReminderResponse";
        deprecated = false;
      };
      "StartStream" = {
        camelName = "startStream";
        fullName = "tokuly.live.v1.LiveStreamService/StartStream";
        path = "/tokuly.live.v1.LiveStreamService/StartStream";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.live.v1.StartStreamRequest";
        responseType = "tokuly.live.v1.StartStreamResponse";
        deprecated = false;
      };
      "UpdateStream" = {
        camelName = "updateStream";
        fullName = "tokuly.live.v1.LiveStreamService/UpdateStream";
        path = "/tokuly.live.v1.LiveStreamService/UpdateStream";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.live.v1.UpdateStreamRequest";
        responseType = "tokuly.live.v1.UpdateStreamResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.live.v1.OverlayService" = {
    domain = "live";
    version = "v1";
    methods = {
      "CreateOverlay" = {
        camelName = "createOverlay";
        fullName = "tokuly.live.v1.OverlayService/CreateOverlay";
        path = "/tokuly.live.v1.OverlayService/CreateOverlay";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.live.v1.CreateOverlayRequest";
        responseType = "tokuly.live.v1.CreateOverlayResponse";
        deprecated = false;
      };
      "DeleteOverlay" = {
        camelName = "deleteOverlay";
        fullName = "tokuly.live.v1.OverlayService/DeleteOverlay";
        path = "/tokuly.live.v1.OverlayService/DeleteOverlay";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.live.v1.DeleteOverlayRequest";
        responseType = "tokuly.live.v1.DeleteOverlayResponse";
        deprecated = false;
      };
      "GetOverlay" = {
        camelName = "getOverlay";
        fullName = "tokuly.live.v1.OverlayService/GetOverlay";
        path = "/tokuly.live.v1.OverlayService/GetOverlay";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.live.v1.GetOverlayRequest";
        responseType = "tokuly.live.v1.GetOverlayResponse";
        deprecated = false;
      };
      "ListOverlayPresets" = {
        camelName = "listOverlayPresets";
        fullName = "tokuly.live.v1.OverlayService/ListOverlayPresets";
        path = "/tokuly.live.v1.OverlayService/ListOverlayPresets";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.live.v1.ListOverlayPresetsRequest";
        responseType = "tokuly.live.v1.ListOverlayPresetsResponse";
        deprecated = false;
      };
      "ListOverlays" = {
        camelName = "listOverlays";
        fullName = "tokuly.live.v1.OverlayService/ListOverlays";
        path = "/tokuly.live.v1.OverlayService/ListOverlays";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.live.v1.ListOverlaysRequest";
        responseType = "tokuly.live.v1.ListOverlaysResponse";
        deprecated = false;
      };
      "RotateOverlayToken" = {
        camelName = "rotateOverlayToken";
        fullName = "tokuly.live.v1.OverlayService/RotateOverlayToken";
        path = "/tokuly.live.v1.OverlayService/RotateOverlayToken";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.live.v1.RotateOverlayTokenRequest";
        responseType = "tokuly.live.v1.RotateOverlayTokenResponse";
        deprecated = false;
      };
      "SendTestAlert" = {
        camelName = "sendTestAlert";
        fullName = "tokuly.live.v1.OverlayService/SendTestAlert";
        path = "/tokuly.live.v1.OverlayService/SendTestAlert";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.live.v1.SendTestAlertRequest";
        responseType = "tokuly.live.v1.SendTestAlertResponse";
        deprecated = false;
      };
      "UpdateOverlay" = {
        camelName = "updateOverlay";
        fullName = "tokuly.live.v1.OverlayService/UpdateOverlay";
        path = "/tokuly.live.v1.OverlayService/UpdateOverlay";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.live.v1.UpdateOverlayRequest";
        responseType = "tokuly.live.v1.UpdateOverlayResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.media.v1.MediaService" = {
    domain = "media";
    version = "v1";
    methods = {
      "AbortUpload" = {
        camelName = "abortUpload";
        fullName = "tokuly.media.v1.MediaService/AbortUpload";
        path = "/tokuly.media.v1.MediaService/AbortUpload";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.media.v1.AbortUploadRequest";
        responseType = "tokuly.media.v1.AbortUploadResponse";
        deprecated = false;
      };
      "BatchGetAssets" = {
        camelName = "batchGetAssets";
        fullName = "tokuly.media.v1.MediaService/BatchGetAssets";
        path = "/tokuly.media.v1.MediaService/BatchGetAssets";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.media.v1.BatchGetAssetsRequest";
        responseType = "tokuly.media.v1.BatchGetAssetsResponse";
        deprecated = false;
      };
      "CompleteUpload" = {
        camelName = "completeUpload";
        fullName = "tokuly.media.v1.MediaService/CompleteUpload";
        path = "/tokuly.media.v1.MediaService/CompleteUpload";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.media.v1.CompleteUploadRequest";
        responseType = "tokuly.media.v1.CompleteUploadResponse";
        deprecated = false;
      };
      "CreateUpload" = {
        camelName = "createUpload";
        fullName = "tokuly.media.v1.MediaService/CreateUpload";
        path = "/tokuly.media.v1.MediaService/CreateUpload";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.media.v1.CreateUploadRequest";
        responseType = "tokuly.media.v1.CreateUploadResponse";
        deprecated = false;
      };
      "DeleteAsset" = {
        camelName = "deleteAsset";
        fullName = "tokuly.media.v1.MediaService/DeleteAsset";
        path = "/tokuly.media.v1.MediaService/DeleteAsset";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.media.v1.DeleteAssetRequest";
        responseType = "tokuly.media.v1.DeleteAssetResponse";
        deprecated = false;
      };
      "GetAsset" = {
        camelName = "getAsset";
        fullName = "tokuly.media.v1.MediaService/GetAsset";
        path = "/tokuly.media.v1.MediaService/GetAsset";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.media.v1.GetAssetRequest";
        responseType = "tokuly.media.v1.GetAssetResponse";
        deprecated = false;
      };
      "GetLinkPreview" = {
        camelName = "getLinkPreview";
        fullName = "tokuly.media.v1.MediaService/GetLinkPreview";
        path = "/tokuly.media.v1.MediaService/GetLinkPreview";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.media.v1.GetLinkPreviewRequest";
        responseType = "tokuly.media.v1.GetLinkPreviewResponse";
        deprecated = false;
      };
      "GetUploadParts" = {
        camelName = "getUploadParts";
        fullName = "tokuly.media.v1.MediaService/GetUploadParts";
        path = "/tokuly.media.v1.MediaService/GetUploadParts";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.media.v1.GetUploadPartsRequest";
        responseType = "tokuly.media.v1.GetUploadPartsResponse";
        deprecated = false;
      };
      "WatchAsset" = {
        camelName = "watchAsset";
        fullName = "tokuly.media.v1.MediaService/WatchAsset";
        path = "/tokuly.media.v1.MediaService/WatchAsset";
        kind = "server_streaming";
        clientStreaming = false;
        serverStreaming = true;
        requestType = "tokuly.media.v1.WatchAssetRequest";
        responseType = "tokuly.media.v1.WatchAssetResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.moments.v1.MomentAdminService" = {
    domain = "moments";
    version = "v1";
    methods = {
      "ListPromptRegions" = {
        camelName = "listPromptRegions";
        fullName = "tokuly.moments.v1.MomentAdminService/ListPromptRegions";
        path = "/tokuly.moments.v1.MomentAdminService/ListPromptRegions";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.moments.v1.ListPromptRegionsRequest";
        responseType = "tokuly.moments.v1.ListPromptRegionsResponse";
        deprecated = false;
      };
      "SendPromptNow" = {
        camelName = "sendPromptNow";
        fullName = "tokuly.moments.v1.MomentAdminService/SendPromptNow";
        path = "/tokuly.moments.v1.MomentAdminService/SendPromptNow";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.moments.v1.SendPromptNowRequest";
        responseType = "tokuly.moments.v1.SendPromptNowResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.moments.v1.MomentReactionService" = {
    domain = "moments";
    version = "v1";
    methods = {
      "DeleteRealmoji" = {
        camelName = "deleteRealmoji";
        fullName = "tokuly.moments.v1.MomentReactionService/DeleteRealmoji";
        path = "/tokuly.moments.v1.MomentReactionService/DeleteRealmoji";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.moments.v1.DeleteRealmojiRequest";
        responseType = "tokuly.moments.v1.DeleteRealmojiResponse";
        deprecated = false;
      };
      "ListReactions" = {
        camelName = "listReactions";
        fullName = "tokuly.moments.v1.MomentReactionService/ListReactions";
        path = "/tokuly.moments.v1.MomentReactionService/ListReactions";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.moments.v1.ListReactionsRequest";
        responseType = "tokuly.moments.v1.ListReactionsResponse";
        deprecated = false;
      };
      "ListRealmojis" = {
        camelName = "listRealmojis";
        fullName = "tokuly.moments.v1.MomentReactionService/ListRealmojis";
        path = "/tokuly.moments.v1.MomentReactionService/ListRealmojis";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.moments.v1.ListRealmojisRequest";
        responseType = "tokuly.moments.v1.ListRealmojisResponse";
        deprecated = false;
      };
      "React" = {
        camelName = "react";
        fullName = "tokuly.moments.v1.MomentReactionService/React";
        path = "/tokuly.moments.v1.MomentReactionService/React";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.moments.v1.ReactRequest";
        responseType = "tokuly.moments.v1.ReactResponse";
        deprecated = false;
      };
      "RemoveReaction" = {
        camelName = "removeReaction";
        fullName = "tokuly.moments.v1.MomentReactionService/RemoveReaction";
        path = "/tokuly.moments.v1.MomentReactionService/RemoveReaction";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.moments.v1.RemoveReactionRequest";
        responseType = "tokuly.moments.v1.RemoveReactionResponse";
        deprecated = false;
      };
      "SetRealmoji" = {
        camelName = "setRealmoji";
        fullName = "tokuly.moments.v1.MomentReactionService/SetRealmoji";
        path = "/tokuly.moments.v1.MomentReactionService/SetRealmoji";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.moments.v1.SetRealmojiRequest";
        responseType = "tokuly.moments.v1.SetRealmojiResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.moments.v1.MomentService" = {
    domain = "moments";
    version = "v1";
    methods = {
      "DeleteMoment" = {
        camelName = "deleteMoment";
        fullName = "tokuly.moments.v1.MomentService/DeleteMoment";
        path = "/tokuly.moments.v1.MomentService/DeleteMoment";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.moments.v1.DeleteMomentRequest";
        responseType = "tokuly.moments.v1.DeleteMomentResponse";
        deprecated = false;
      };
      "GetCalendar" = {
        camelName = "getCalendar";
        fullName = "tokuly.moments.v1.MomentService/GetCalendar";
        path = "/tokuly.moments.v1.MomentService/GetCalendar";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.moments.v1.GetCalendarRequest";
        responseType = "tokuly.moments.v1.GetCalendarResponse";
        deprecated = false;
      };
      "GetMoment" = {
        camelName = "getMoment";
        fullName = "tokuly.moments.v1.MomentService/GetMoment";
        path = "/tokuly.moments.v1.MomentService/GetMoment";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.moments.v1.GetMomentRequest";
        responseType = "tokuly.moments.v1.GetMomentResponse";
        deprecated = false;
      };
      "GetMomentSettings" = {
        camelName = "getMomentSettings";
        fullName = "tokuly.moments.v1.MomentService/GetMomentSettings";
        path = "/tokuly.moments.v1.MomentService/GetMomentSettings";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.moments.v1.GetMomentSettingsRequest";
        responseType = "tokuly.moments.v1.GetMomentSettingsResponse";
        deprecated = false;
      };
      "GetToday" = {
        camelName = "getToday";
        fullName = "tokuly.moments.v1.MomentService/GetToday";
        path = "/tokuly.moments.v1.MomentService/GetToday";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.moments.v1.GetTodayRequest";
        responseType = "tokuly.moments.v1.GetTodayResponse";
        deprecated = false;
      };
      "ListFriendMoments" = {
        camelName = "listFriendMoments";
        fullName = "tokuly.moments.v1.MomentService/ListFriendMoments";
        path = "/tokuly.moments.v1.MomentService/ListFriendMoments";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.moments.v1.ListFriendMomentsRequest";
        responseType = "tokuly.moments.v1.ListFriendMomentsResponse";
        deprecated = false;
      };
      "ListMapMoments" = {
        camelName = "listMapMoments";
        fullName = "tokuly.moments.v1.MomentService/ListMapMoments";
        path = "/tokuly.moments.v1.MomentService/ListMapMoments";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.moments.v1.ListMapMomentsRequest";
        responseType = "tokuly.moments.v1.ListMapMomentsResponse";
        deprecated = false;
      };
      "PostMoment" = {
        camelName = "postMoment";
        fullName = "tokuly.moments.v1.MomentService/PostMoment";
        path = "/tokuly.moments.v1.MomentService/PostMoment";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.moments.v1.PostMomentRequest";
        responseType = "tokuly.moments.v1.PostMomentResponse";
        deprecated = false;
      };
      "UpdateMomentSettings" = {
        camelName = "updateMomentSettings";
        fullName = "tokuly.moments.v1.MomentService/UpdateMomentSettings";
        path = "/tokuly.moments.v1.MomentService/UpdateMomentSettings";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.moments.v1.UpdateMomentSettingsRequest";
        responseType = "tokuly.moments.v1.UpdateMomentSettingsResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.notes.v1.AntennaService" = {
    domain = "notes";
    version = "v1";
    methods = {
      "CreateAntenna" = {
        camelName = "createAntenna";
        fullName = "tokuly.notes.v1.AntennaService/CreateAntenna";
        path = "/tokuly.notes.v1.AntennaService/CreateAntenna";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.CreateAntennaRequest";
        responseType = "tokuly.notes.v1.CreateAntennaResponse";
        deprecated = false;
      };
      "DeleteAntenna" = {
        camelName = "deleteAntenna";
        fullName = "tokuly.notes.v1.AntennaService/DeleteAntenna";
        path = "/tokuly.notes.v1.AntennaService/DeleteAntenna";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.DeleteAntennaRequest";
        responseType = "tokuly.notes.v1.DeleteAntennaResponse";
        deprecated = false;
      };
      "GetAntenna" = {
        camelName = "getAntenna";
        fullName = "tokuly.notes.v1.AntennaService/GetAntenna";
        path = "/tokuly.notes.v1.AntennaService/GetAntenna";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.GetAntennaRequest";
        responseType = "tokuly.notes.v1.GetAntennaResponse";
        deprecated = false;
      };
      "GetAntennaTimeline" = {
        camelName = "getAntennaTimeline";
        fullName = "tokuly.notes.v1.AntennaService/GetAntennaTimeline";
        path = "/tokuly.notes.v1.AntennaService/GetAntennaTimeline";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.GetAntennaTimelineRequest";
        responseType = "tokuly.notes.v1.GetAntennaTimelineResponse";
        deprecated = false;
      };
      "ListAntennas" = {
        camelName = "listAntennas";
        fullName = "tokuly.notes.v1.AntennaService/ListAntennas";
        path = "/tokuly.notes.v1.AntennaService/ListAntennas";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.ListAntennasRequest";
        responseType = "tokuly.notes.v1.ListAntennasResponse";
        deprecated = false;
      };
      "UpdateAntenna" = {
        camelName = "updateAntenna";
        fullName = "tokuly.notes.v1.AntennaService/UpdateAntenna";
        path = "/tokuly.notes.v1.AntennaService/UpdateAntenna";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.UpdateAntennaRequest";
        responseType = "tokuly.notes.v1.UpdateAntennaResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.notes.v1.ClipService" = {
    domain = "notes";
    version = "v1";
    methods = {
      "AddNoteToClip" = {
        camelName = "addNoteToClip";
        fullName = "tokuly.notes.v1.ClipService/AddNoteToClip";
        path = "/tokuly.notes.v1.ClipService/AddNoteToClip";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.AddNoteToClipRequest";
        responseType = "tokuly.notes.v1.AddNoteToClipResponse";
        deprecated = false;
      };
      "CreateClip" = {
        camelName = "createClip";
        fullName = "tokuly.notes.v1.ClipService/CreateClip";
        path = "/tokuly.notes.v1.ClipService/CreateClip";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.CreateClipRequest";
        responseType = "tokuly.notes.v1.CreateClipResponse";
        deprecated = false;
      };
      "DeleteClip" = {
        camelName = "deleteClip";
        fullName = "tokuly.notes.v1.ClipService/DeleteClip";
        path = "/tokuly.notes.v1.ClipService/DeleteClip";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.DeleteClipRequest";
        responseType = "tokuly.notes.v1.DeleteClipResponse";
        deprecated = false;
      };
      "GetClip" = {
        camelName = "getClip";
        fullName = "tokuly.notes.v1.ClipService/GetClip";
        path = "/tokuly.notes.v1.ClipService/GetClip";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.GetClipRequest";
        responseType = "tokuly.notes.v1.GetClipResponse";
        deprecated = false;
      };
      "GetClipNotes" = {
        camelName = "getClipNotes";
        fullName = "tokuly.notes.v1.ClipService/GetClipNotes";
        path = "/tokuly.notes.v1.ClipService/GetClipNotes";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.GetClipNotesRequest";
        responseType = "tokuly.notes.v1.GetClipNotesResponse";
        deprecated = false;
      };
      "ListClips" = {
        camelName = "listClips";
        fullName = "tokuly.notes.v1.ClipService/ListClips";
        path = "/tokuly.notes.v1.ClipService/ListClips";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.ListClipsRequest";
        responseType = "tokuly.notes.v1.ListClipsResponse";
        deprecated = false;
      };
      "ListNoteClips" = {
        camelName = "listNoteClips";
        fullName = "tokuly.notes.v1.ClipService/ListNoteClips";
        path = "/tokuly.notes.v1.ClipService/ListNoteClips";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.ListNoteClipsRequest";
        responseType = "tokuly.notes.v1.ListNoteClipsResponse";
        deprecated = false;
      };
      "RemoveNoteFromClip" = {
        camelName = "removeNoteFromClip";
        fullName = "tokuly.notes.v1.ClipService/RemoveNoteFromClip";
        path = "/tokuly.notes.v1.ClipService/RemoveNoteFromClip";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.RemoveNoteFromClipRequest";
        responseType = "tokuly.notes.v1.RemoveNoteFromClipResponse";
        deprecated = false;
      };
      "UpdateClip" = {
        camelName = "updateClip";
        fullName = "tokuly.notes.v1.ClipService/UpdateClip";
        path = "/tokuly.notes.v1.ClipService/UpdateClip";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.UpdateClipRequest";
        responseType = "tokuly.notes.v1.UpdateClipResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.notes.v1.NoteChannelService" = {
    domain = "notes";
    version = "v1";
    methods = {
      "AddChannelModerator" = {
        camelName = "addChannelModerator";
        fullName = "tokuly.notes.v1.NoteChannelService/AddChannelModerator";
        path = "/tokuly.notes.v1.NoteChannelService/AddChannelModerator";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.AddChannelModeratorRequest";
        responseType = "tokuly.notes.v1.AddChannelModeratorResponse";
        deprecated = false;
      };
      "ArchiveChannel" = {
        camelName = "archiveChannel";
        fullName = "tokuly.notes.v1.NoteChannelService/ArchiveChannel";
        path = "/tokuly.notes.v1.NoteChannelService/ArchiveChannel";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.ArchiveChannelRequest";
        responseType = "tokuly.notes.v1.ArchiveChannelResponse";
        deprecated = false;
      };
      "CreateChannel" = {
        camelName = "createChannel";
        fullName = "tokuly.notes.v1.NoteChannelService/CreateChannel";
        path = "/tokuly.notes.v1.NoteChannelService/CreateChannel";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.CreateChannelRequest";
        responseType = "tokuly.notes.v1.CreateChannelResponse";
        deprecated = false;
      };
      "FollowChannel" = {
        camelName = "followChannel";
        fullName = "tokuly.notes.v1.NoteChannelService/FollowChannel";
        path = "/tokuly.notes.v1.NoteChannelService/FollowChannel";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.FollowChannelRequest";
        responseType = "tokuly.notes.v1.FollowChannelResponse";
        deprecated = false;
      };
      "GetChannel" = {
        camelName = "getChannel";
        fullName = "tokuly.notes.v1.NoteChannelService/GetChannel";
        path = "/tokuly.notes.v1.NoteChannelService/GetChannel";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.GetChannelRequest";
        responseType = "tokuly.notes.v1.GetChannelResponse";
        deprecated = false;
      };
      "GetChannelTimeline" = {
        camelName = "getChannelTimeline";
        fullName = "tokuly.notes.v1.NoteChannelService/GetChannelTimeline";
        path = "/tokuly.notes.v1.NoteChannelService/GetChannelTimeline";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.GetChannelTimelineRequest";
        responseType = "tokuly.notes.v1.GetChannelTimelineResponse";
        deprecated = false;
      };
      "ListChannelModerators" = {
        camelName = "listChannelModerators";
        fullName = "tokuly.notes.v1.NoteChannelService/ListChannelModerators";
        path = "/tokuly.notes.v1.NoteChannelService/ListChannelModerators";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.ListChannelModeratorsRequest";
        responseType = "tokuly.notes.v1.ListChannelModeratorsResponse";
        deprecated = false;
      };
      "ListChannels" = {
        camelName = "listChannels";
        fullName = "tokuly.notes.v1.NoteChannelService/ListChannels";
        path = "/tokuly.notes.v1.NoteChannelService/ListChannels";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.ListChannelsRequest";
        responseType = "tokuly.notes.v1.ListChannelsResponse";
        deprecated = false;
      };
      "PinChannelNote" = {
        camelName = "pinChannelNote";
        fullName = "tokuly.notes.v1.NoteChannelService/PinChannelNote";
        path = "/tokuly.notes.v1.NoteChannelService/PinChannelNote";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.PinChannelNoteRequest";
        responseType = "tokuly.notes.v1.PinChannelNoteResponse";
        deprecated = false;
      };
      "RemoveChannelModerator" = {
        camelName = "removeChannelModerator";
        fullName = "tokuly.notes.v1.NoteChannelService/RemoveChannelModerator";
        path = "/tokuly.notes.v1.NoteChannelService/RemoveChannelModerator";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.RemoveChannelModeratorRequest";
        responseType = "tokuly.notes.v1.RemoveChannelModeratorResponse";
        deprecated = false;
      };
      "RemoveChannelNote" = {
        camelName = "removeChannelNote";
        fullName = "tokuly.notes.v1.NoteChannelService/RemoveChannelNote";
        path = "/tokuly.notes.v1.NoteChannelService/RemoveChannelNote";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.RemoveChannelNoteRequest";
        responseType = "tokuly.notes.v1.RemoveChannelNoteResponse";
        deprecated = false;
      };
      "UnfollowChannel" = {
        camelName = "unfollowChannel";
        fullName = "tokuly.notes.v1.NoteChannelService/UnfollowChannel";
        path = "/tokuly.notes.v1.NoteChannelService/UnfollowChannel";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.UnfollowChannelRequest";
        responseType = "tokuly.notes.v1.UnfollowChannelResponse";
        deprecated = false;
      };
      "UnpinChannelNote" = {
        camelName = "unpinChannelNote";
        fullName = "tokuly.notes.v1.NoteChannelService/UnpinChannelNote";
        path = "/tokuly.notes.v1.NoteChannelService/UnpinChannelNote";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.UnpinChannelNoteRequest";
        responseType = "tokuly.notes.v1.UnpinChannelNoteResponse";
        deprecated = false;
      };
      "UpdateChannel" = {
        camelName = "updateChannel";
        fullName = "tokuly.notes.v1.NoteChannelService/UpdateChannel";
        path = "/tokuly.notes.v1.NoteChannelService/UpdateChannel";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.UpdateChannelRequest";
        responseType = "tokuly.notes.v1.UpdateChannelResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.notes.v1.NoteDraftService" = {
    domain = "notes";
    version = "v1";
    methods = {
      "DeleteDraft" = {
        camelName = "deleteDraft";
        fullName = "tokuly.notes.v1.NoteDraftService/DeleteDraft";
        path = "/tokuly.notes.v1.NoteDraftService/DeleteDraft";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.DeleteDraftRequest";
        responseType = "tokuly.notes.v1.DeleteDraftResponse";
        deprecated = false;
      };
      "GetDraft" = {
        camelName = "getDraft";
        fullName = "tokuly.notes.v1.NoteDraftService/GetDraft";
        path = "/tokuly.notes.v1.NoteDraftService/GetDraft";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.GetDraftRequest";
        responseType = "tokuly.notes.v1.GetDraftResponse";
        deprecated = false;
      };
      "ListDrafts" = {
        camelName = "listDrafts";
        fullName = "tokuly.notes.v1.NoteDraftService/ListDrafts";
        path = "/tokuly.notes.v1.NoteDraftService/ListDrafts";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.ListDraftsRequest";
        responseType = "tokuly.notes.v1.ListDraftsResponse";
        deprecated = false;
      };
      "PublishDraft" = {
        camelName = "publishDraft";
        fullName = "tokuly.notes.v1.NoteDraftService/PublishDraft";
        path = "/tokuly.notes.v1.NoteDraftService/PublishDraft";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.PublishDraftRequest";
        responseType = "tokuly.notes.v1.PublishDraftResponse";
        deprecated = false;
      };
      "SaveDraft" = {
        camelName = "saveDraft";
        fullName = "tokuly.notes.v1.NoteDraftService/SaveDraft";
        path = "/tokuly.notes.v1.NoteDraftService/SaveDraft";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.SaveDraftRequest";
        responseType = "tokuly.notes.v1.SaveDraftResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.notes.v1.NoteListService" = {
    domain = "notes";
    version = "v1";
    methods = {
      "AddListMembers" = {
        camelName = "addListMembers";
        fullName = "tokuly.notes.v1.NoteListService/AddListMembers";
        path = "/tokuly.notes.v1.NoteListService/AddListMembers";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.AddListMembersRequest";
        responseType = "tokuly.notes.v1.AddListMembersResponse";
        deprecated = false;
      };
      "CreateList" = {
        camelName = "createList";
        fullName = "tokuly.notes.v1.NoteListService/CreateList";
        path = "/tokuly.notes.v1.NoteListService/CreateList";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.CreateListRequest";
        responseType = "tokuly.notes.v1.CreateListResponse";
        deprecated = false;
      };
      "DeleteList" = {
        camelName = "deleteList";
        fullName = "tokuly.notes.v1.NoteListService/DeleteList";
        path = "/tokuly.notes.v1.NoteListService/DeleteList";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.DeleteListRequest";
        responseType = "tokuly.notes.v1.DeleteListResponse";
        deprecated = false;
      };
      "FollowList" = {
        camelName = "followList";
        fullName = "tokuly.notes.v1.NoteListService/FollowList";
        path = "/tokuly.notes.v1.NoteListService/FollowList";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.FollowListRequest";
        responseType = "tokuly.notes.v1.FollowListResponse";
        deprecated = false;
      };
      "GetList" = {
        camelName = "getList";
        fullName = "tokuly.notes.v1.NoteListService/GetList";
        path = "/tokuly.notes.v1.NoteListService/GetList";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.GetListRequest";
        responseType = "tokuly.notes.v1.GetListResponse";
        deprecated = false;
      };
      "GetListTimeline" = {
        camelName = "getListTimeline";
        fullName = "tokuly.notes.v1.NoteListService/GetListTimeline";
        path = "/tokuly.notes.v1.NoteListService/GetListTimeline";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.GetListTimelineRequest";
        responseType = "tokuly.notes.v1.GetListTimelineResponse";
        deprecated = false;
      };
      "LeaveList" = {
        camelName = "leaveList";
        fullName = "tokuly.notes.v1.NoteListService/LeaveList";
        path = "/tokuly.notes.v1.NoteListService/LeaveList";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.LeaveListRequest";
        responseType = "tokuly.notes.v1.LeaveListResponse";
        deprecated = false;
      };
      "ListFollowedLists" = {
        camelName = "listFollowedLists";
        fullName = "tokuly.notes.v1.NoteListService/ListFollowedLists";
        path = "/tokuly.notes.v1.NoteListService/ListFollowedLists";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.ListFollowedListsRequest";
        responseType = "tokuly.notes.v1.ListFollowedListsResponse";
        deprecated = false;
      };
      "ListListMembers" = {
        camelName = "listListMembers";
        fullName = "tokuly.notes.v1.NoteListService/ListListMembers";
        path = "/tokuly.notes.v1.NoteListService/ListListMembers";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.ListListMembersRequest";
        responseType = "tokuly.notes.v1.ListListMembersResponse";
        deprecated = false;
      };
      "ListLists" = {
        camelName = "listLists";
        fullName = "tokuly.notes.v1.NoteListService/ListLists";
        path = "/tokuly.notes.v1.NoteListService/ListLists";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.ListListsRequest";
        responseType = "tokuly.notes.v1.ListListsResponse";
        deprecated = false;
      };
      "ListListsContainingMe" = {
        camelName = "listListsContainingMe";
        fullName = "tokuly.notes.v1.NoteListService/ListListsContainingMe";
        path = "/tokuly.notes.v1.NoteListService/ListListsContainingMe";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.ListListsContainingMeRequest";
        responseType = "tokuly.notes.v1.ListListsContainingMeResponse";
        deprecated = false;
      };
      "RemoveListMembers" = {
        camelName = "removeListMembers";
        fullName = "tokuly.notes.v1.NoteListService/RemoveListMembers";
        path = "/tokuly.notes.v1.NoteListService/RemoveListMembers";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.RemoveListMembersRequest";
        responseType = "tokuly.notes.v1.RemoveListMembersResponse";
        deprecated = false;
      };
      "UnfollowList" = {
        camelName = "unfollowList";
        fullName = "tokuly.notes.v1.NoteListService/UnfollowList";
        path = "/tokuly.notes.v1.NoteListService/UnfollowList";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.UnfollowListRequest";
        responseType = "tokuly.notes.v1.UnfollowListResponse";
        deprecated = false;
      };
      "UpdateList" = {
        camelName = "updateList";
        fullName = "tokuly.notes.v1.NoteListService/UpdateList";
        path = "/tokuly.notes.v1.NoteListService/UpdateList";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.UpdateListRequest";
        responseType = "tokuly.notes.v1.UpdateListResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.notes.v1.NoteMuteService" = {
    domain = "notes";
    version = "v1";
    methods = {
      "GetMuteSettings" = {
        camelName = "getMuteSettings";
        fullName = "tokuly.notes.v1.NoteMuteService/GetMuteSettings";
        path = "/tokuly.notes.v1.NoteMuteService/GetMuteSettings";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.GetMuteSettingsRequest";
        responseType = "tokuly.notes.v1.GetMuteSettingsResponse";
        deprecated = false;
      };
      "HideRenotesFrom" = {
        camelName = "hideRenotesFrom";
        fullName = "tokuly.notes.v1.NoteMuteService/HideRenotesFrom";
        path = "/tokuly.notes.v1.NoteMuteService/HideRenotesFrom";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.HideRenotesFromRequest";
        responseType = "tokuly.notes.v1.HideRenotesFromResponse";
        deprecated = false;
      };
      "MuteThread" = {
        camelName = "muteThread";
        fullName = "tokuly.notes.v1.NoteMuteService/MuteThread";
        path = "/tokuly.notes.v1.NoteMuteService/MuteThread";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.MuteThreadRequest";
        responseType = "tokuly.notes.v1.MuteThreadResponse";
        deprecated = false;
      };
      "ShowRenotesFrom" = {
        camelName = "showRenotesFrom";
        fullName = "tokuly.notes.v1.NoteMuteService/ShowRenotesFrom";
        path = "/tokuly.notes.v1.NoteMuteService/ShowRenotesFrom";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.ShowRenotesFromRequest";
        responseType = "tokuly.notes.v1.ShowRenotesFromResponse";
        deprecated = false;
      };
      "UnmuteThread" = {
        camelName = "unmuteThread";
        fullName = "tokuly.notes.v1.NoteMuteService/UnmuteThread";
        path = "/tokuly.notes.v1.NoteMuteService/UnmuteThread";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.UnmuteThreadRequest";
        responseType = "tokuly.notes.v1.UnmuteThreadResponse";
        deprecated = false;
      };
      "UpdateMutedWords" = {
        camelName = "updateMutedWords";
        fullName = "tokuly.notes.v1.NoteMuteService/UpdateMutedWords";
        path = "/tokuly.notes.v1.NoteMuteService/UpdateMutedWords";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.UpdateMutedWordsRequest";
        responseType = "tokuly.notes.v1.UpdateMutedWordsResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.notes.v1.NoteService" = {
    domain = "notes";
    version = "v1";
    methods = {
      "AgreeToNoteRules" = {
        camelName = "agreeToNoteRules";
        fullName = "tokuly.notes.v1.NoteService/AgreeToNoteRules";
        path = "/tokuly.notes.v1.NoteService/AgreeToNoteRules";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.AgreeToNoteRulesRequest";
        responseType = "tokuly.notes.v1.AgreeToNoteRulesResponse";
        deprecated = false;
      };
      "BatchGetNotes" = {
        camelName = "batchGetNotes";
        fullName = "tokuly.notes.v1.NoteService/BatchGetNotes";
        path = "/tokuly.notes.v1.NoteService/BatchGetNotes";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.BatchGetNotesRequest";
        responseType = "tokuly.notes.v1.BatchGetNotesResponse";
        deprecated = false;
      };
      "CreateNote" = {
        camelName = "createNote";
        fullName = "tokuly.notes.v1.NoteService/CreateNote";
        path = "/tokuly.notes.v1.NoteService/CreateNote";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.CreateNoteRequest";
        responseType = "tokuly.notes.v1.CreateNoteResponse";
        deprecated = false;
      };
      "DeleteNote" = {
        camelName = "deleteNote";
        fullName = "tokuly.notes.v1.NoteService/DeleteNote";
        path = "/tokuly.notes.v1.NoteService/DeleteNote";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.DeleteNoteRequest";
        responseType = "tokuly.notes.v1.DeleteNoteResponse";
        deprecated = false;
      };
      "EditNote" = {
        camelName = "editNote";
        fullName = "tokuly.notes.v1.NoteService/EditNote";
        path = "/tokuly.notes.v1.NoteService/EditNote";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.EditNoteRequest";
        responseType = "tokuly.notes.v1.EditNoteResponse";
        deprecated = false;
      };
      "GetFollowingTimeline" = {
        camelName = "getFollowingTimeline";
        fullName = "tokuly.notes.v1.NoteService/GetFollowingTimeline";
        path = "/tokuly.notes.v1.NoteService/GetFollowingTimeline";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.GetFollowingTimelineRequest";
        responseType = "tokuly.notes.v1.GetFollowingTimelineResponse";
        deprecated = false;
      };
      "GetGlobalTimeline" = {
        camelName = "getGlobalTimeline";
        fullName = "tokuly.notes.v1.NoteService/GetGlobalTimeline";
        path = "/tokuly.notes.v1.NoteService/GetGlobalTimeline";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.GetGlobalTimelineRequest";
        responseType = "tokuly.notes.v1.GetGlobalTimelineResponse";
        deprecated = false;
      };
      "GetHashtagTimeline" = {
        camelName = "getHashtagTimeline";
        fullName = "tokuly.notes.v1.NoteService/GetHashtagTimeline";
        path = "/tokuly.notes.v1.NoteService/GetHashtagTimeline";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.GetHashtagTimelineRequest";
        responseType = "tokuly.notes.v1.GetHashtagTimelineResponse";
        deprecated = false;
      };
      "GetHomeTimeline" = {
        camelName = "getHomeTimeline";
        fullName = "tokuly.notes.v1.NoteService/GetHomeTimeline";
        path = "/tokuly.notes.v1.NoteService/GetHomeTimeline";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.GetHomeTimelineRequest";
        responseType = "tokuly.notes.v1.GetHomeTimelineResponse";
        deprecated = false;
      };
      "GetMentionsTimeline" = {
        camelName = "getMentionsTimeline";
        fullName = "tokuly.notes.v1.NoteService/GetMentionsTimeline";
        path = "/tokuly.notes.v1.NoteService/GetMentionsTimeline";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.GetMentionsTimelineRequest";
        responseType = "tokuly.notes.v1.GetMentionsTimelineResponse";
        deprecated = false;
      };
      "GetNote" = {
        camelName = "getNote";
        fullName = "tokuly.notes.v1.NoteService/GetNote";
        path = "/tokuly.notes.v1.NoteService/GetNote";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.GetNoteRequest";
        responseType = "tokuly.notes.v1.GetNoteResponse";
        deprecated = false;
      };
      "GetNoteAnalytics" = {
        camelName = "getNoteAnalytics";
        fullName = "tokuly.notes.v1.NoteService/GetNoteAnalytics";
        path = "/tokuly.notes.v1.NoteService/GetNoteAnalytics";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.GetNoteAnalyticsRequest";
        responseType = "tokuly.notes.v1.GetNoteAnalyticsResponse";
        deprecated = false;
      };
      "GetNoteRules" = {
        camelName = "getNoteRules";
        fullName = "tokuly.notes.v1.NoteService/GetNoteRules";
        path = "/tokuly.notes.v1.NoteService/GetNoteRules";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.GetNoteRulesRequest";
        responseType = "tokuly.notes.v1.GetNoteRulesResponse";
        deprecated = false;
      };
      "GetNoteThread" = {
        camelName = "getNoteThread";
        fullName = "tokuly.notes.v1.NoteService/GetNoteThread";
        path = "/tokuly.notes.v1.NoteService/GetNoteThread";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.GetNoteThreadRequest";
        responseType = "tokuly.notes.v1.GetNoteThreadResponse";
        deprecated = false;
      };
      "GetUserTimeline" = {
        camelName = "getUserTimeline";
        fullName = "tokuly.notes.v1.NoteService/GetUserTimeline";
        path = "/tokuly.notes.v1.NoteService/GetUserTimeline";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.GetUserTimelineRequest";
        responseType = "tokuly.notes.v1.GetUserTimelineResponse";
        deprecated = false;
      };
      "LikeNote" = {
        camelName = "likeNote";
        fullName = "tokuly.notes.v1.NoteService/LikeNote";
        path = "/tokuly.notes.v1.NoteService/LikeNote";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.LikeNoteRequest";
        responseType = "tokuly.notes.v1.LikeNoteResponse";
        deprecated = false;
      };
      "ListNoteEdits" = {
        camelName = "listNoteEdits";
        fullName = "tokuly.notes.v1.NoteService/ListNoteEdits";
        path = "/tokuly.notes.v1.NoteService/ListNoteEdits";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.ListNoteEditsRequest";
        responseType = "tokuly.notes.v1.ListNoteEditsResponse";
        deprecated = false;
      };
      "ListNoteLikers" = {
        camelName = "listNoteLikers";
        fullName = "tokuly.notes.v1.NoteService/ListNoteLikers";
        path = "/tokuly.notes.v1.NoteService/ListNoteLikers";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.ListNoteLikersRequest";
        responseType = "tokuly.notes.v1.ListNoteLikersResponse";
        deprecated = false;
      };
      "ListNoteQuotes" = {
        camelName = "listNoteQuotes";
        fullName = "tokuly.notes.v1.NoteService/ListNoteQuotes";
        path = "/tokuly.notes.v1.NoteService/ListNoteQuotes";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.ListNoteQuotesRequest";
        responseType = "tokuly.notes.v1.ListNoteQuotesResponse";
        deprecated = false;
      };
      "ListNoteRenoters" = {
        camelName = "listNoteRenoters";
        fullName = "tokuly.notes.v1.NoteService/ListNoteRenoters";
        path = "/tokuly.notes.v1.NoteService/ListNoteRenoters";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.ListNoteRenotersRequest";
        responseType = "tokuly.notes.v1.ListNoteRenotersResponse";
        deprecated = false;
      };
      "ListTrendingHashtags" = {
        camelName = "listTrendingHashtags";
        fullName = "tokuly.notes.v1.NoteService/ListTrendingHashtags";
        path = "/tokuly.notes.v1.NoteService/ListTrendingHashtags";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.ListTrendingHashtagsRequest";
        responseType = "tokuly.notes.v1.ListTrendingHashtagsResponse";
        deprecated = false;
      };
      "ListTrendingNotes" = {
        camelName = "listTrendingNotes";
        fullName = "tokuly.notes.v1.NoteService/ListTrendingNotes";
        path = "/tokuly.notes.v1.NoteService/ListTrendingNotes";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.ListTrendingNotesRequest";
        responseType = "tokuly.notes.v1.ListTrendingNotesResponse";
        deprecated = false;
      };
      "PinNote" = {
        camelName = "pinNote";
        fullName = "tokuly.notes.v1.NoteService/PinNote";
        path = "/tokuly.notes.v1.NoteService/PinNote";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.PinNoteRequest";
        responseType = "tokuly.notes.v1.PinNoteResponse";
        deprecated = false;
      };
      "RecordNoteViews" = {
        camelName = "recordNoteViews";
        fullName = "tokuly.notes.v1.NoteService/RecordNoteViews";
        path = "/tokuly.notes.v1.NoteService/RecordNoteViews";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.RecordNoteViewsRequest";
        responseType = "tokuly.notes.v1.RecordNoteViewsResponse";
        deprecated = false;
      };
      "RedraftNote" = {
        camelName = "redraftNote";
        fullName = "tokuly.notes.v1.NoteService/RedraftNote";
        path = "/tokuly.notes.v1.NoteService/RedraftNote";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.RedraftNoteRequest";
        responseType = "tokuly.notes.v1.RedraftNoteResponse";
        deprecated = false;
      };
      "RenoteNote" = {
        camelName = "renoteNote";
        fullName = "tokuly.notes.v1.NoteService/RenoteNote";
        path = "/tokuly.notes.v1.NoteService/RenoteNote";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.RenoteNoteRequest";
        responseType = "tokuly.notes.v1.RenoteNoteResponse";
        deprecated = false;
      };
      "SearchHashtags" = {
        camelName = "searchHashtags";
        fullName = "tokuly.notes.v1.NoteService/SearchHashtags";
        path = "/tokuly.notes.v1.NoteService/SearchHashtags";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.SearchHashtagsRequest";
        responseType = "tokuly.notes.v1.SearchHashtagsResponse";
        deprecated = false;
      };
      "SetNoteVisibility" = {
        camelName = "setNoteVisibility";
        fullName = "tokuly.notes.v1.NoteService/SetNoteVisibility";
        path = "/tokuly.notes.v1.NoteService/SetNoteVisibility";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.SetNoteVisibilityRequest";
        responseType = "tokuly.notes.v1.SetNoteVisibilityResponse";
        deprecated = false;
      };
      "UndoRenote" = {
        camelName = "undoRenote";
        fullName = "tokuly.notes.v1.NoteService/UndoRenote";
        path = "/tokuly.notes.v1.NoteService/UndoRenote";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.UndoRenoteRequest";
        responseType = "tokuly.notes.v1.UndoRenoteResponse";
        deprecated = false;
      };
      "UnlikeNote" = {
        camelName = "unlikeNote";
        fullName = "tokuly.notes.v1.NoteService/UnlikeNote";
        path = "/tokuly.notes.v1.NoteService/UnlikeNote";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.UnlikeNoteRequest";
        responseType = "tokuly.notes.v1.UnlikeNoteResponse";
        deprecated = false;
      };
      "UnpinNote" = {
        camelName = "unpinNote";
        fullName = "tokuly.notes.v1.NoteService/UnpinNote";
        path = "/tokuly.notes.v1.NoteService/UnpinNote";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.UnpinNoteRequest";
        responseType = "tokuly.notes.v1.UnpinNoteResponse";
        deprecated = false;
      };
      "VotePoll" = {
        camelName = "votePoll";
        fullName = "tokuly.notes.v1.NoteService/VotePoll";
        path = "/tokuly.notes.v1.NoteService/VotePoll";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.VotePollRequest";
        responseType = "tokuly.notes.v1.VotePollResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.notes.v1.StoryService" = {
    domain = "notes";
    version = "v1";
    methods = {
      "CreateHighlight" = {
        camelName = "createHighlight";
        fullName = "tokuly.notes.v1.StoryService/CreateHighlight";
        path = "/tokuly.notes.v1.StoryService/CreateHighlight";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.CreateHighlightRequest";
        responseType = "tokuly.notes.v1.CreateHighlightResponse";
        deprecated = false;
      };
      "CreateStory" = {
        camelName = "createStory";
        fullName = "tokuly.notes.v1.StoryService/CreateStory";
        path = "/tokuly.notes.v1.StoryService/CreateStory";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.CreateStoryRequest";
        responseType = "tokuly.notes.v1.CreateStoryResponse";
        deprecated = false;
      };
      "DeleteHighlight" = {
        camelName = "deleteHighlight";
        fullName = "tokuly.notes.v1.StoryService/DeleteHighlight";
        path = "/tokuly.notes.v1.StoryService/DeleteHighlight";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.DeleteHighlightRequest";
        responseType = "tokuly.notes.v1.DeleteHighlightResponse";
        deprecated = false;
      };
      "DeleteStory" = {
        camelName = "deleteStory";
        fullName = "tokuly.notes.v1.StoryService/DeleteStory";
        path = "/tokuly.notes.v1.StoryService/DeleteStory";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.DeleteStoryRequest";
        responseType = "tokuly.notes.v1.DeleteStoryResponse";
        deprecated = false;
      };
      "GetHighlight" = {
        camelName = "getHighlight";
        fullName = "tokuly.notes.v1.StoryService/GetHighlight";
        path = "/tokuly.notes.v1.StoryService/GetHighlight";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.GetHighlightRequest";
        responseType = "tokuly.notes.v1.GetHighlightResponse";
        deprecated = false;
      };
      "GetStory" = {
        camelName = "getStory";
        fullName = "tokuly.notes.v1.StoryService/GetStory";
        path = "/tokuly.notes.v1.StoryService/GetStory";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.GetStoryRequest";
        responseType = "tokuly.notes.v1.GetStoryResponse";
        deprecated = false;
      };
      "GetStoryCalendar" = {
        camelName = "getStoryCalendar";
        fullName = "tokuly.notes.v1.StoryService/GetStoryCalendar";
        path = "/tokuly.notes.v1.StoryService/GetStoryCalendar";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.GetStoryCalendarRequest";
        responseType = "tokuly.notes.v1.GetStoryCalendarResponse";
        deprecated = false;
      };
      "GetStoryTray" = {
        camelName = "getStoryTray";
        fullName = "tokuly.notes.v1.StoryService/GetStoryTray";
        path = "/tokuly.notes.v1.StoryService/GetStoryTray";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.GetStoryTrayRequest";
        responseType = "tokuly.notes.v1.GetStoryTrayResponse";
        deprecated = false;
      };
      "ListArchivedStories" = {
        camelName = "listArchivedStories";
        fullName = "tokuly.notes.v1.StoryService/ListArchivedStories";
        path = "/tokuly.notes.v1.StoryService/ListArchivedStories";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.ListArchivedStoriesRequest";
        responseType = "tokuly.notes.v1.ListArchivedStoriesResponse";
        deprecated = false;
      };
      "ListHighlights" = {
        camelName = "listHighlights";
        fullName = "tokuly.notes.v1.StoryService/ListHighlights";
        path = "/tokuly.notes.v1.StoryService/ListHighlights";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.ListHighlightsRequest";
        responseType = "tokuly.notes.v1.ListHighlightsResponse";
        deprecated = false;
      };
      "ListStoryViewers" = {
        camelName = "listStoryViewers";
        fullName = "tokuly.notes.v1.StoryService/ListStoryViewers";
        path = "/tokuly.notes.v1.StoryService/ListStoryViewers";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.ListStoryViewersRequest";
        responseType = "tokuly.notes.v1.ListStoryViewersResponse";
        deprecated = false;
      };
      "ListUserStories" = {
        camelName = "listUserStories";
        fullName = "tokuly.notes.v1.StoryService/ListUserStories";
        path = "/tokuly.notes.v1.StoryService/ListUserStories";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.ListUserStoriesRequest";
        responseType = "tokuly.notes.v1.ListUserStoriesResponse";
        deprecated = false;
      };
      "MarkStoryViewed" = {
        camelName = "markStoryViewed";
        fullName = "tokuly.notes.v1.StoryService/MarkStoryViewed";
        path = "/tokuly.notes.v1.StoryService/MarkStoryViewed";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.MarkStoryViewedRequest";
        responseType = "tokuly.notes.v1.MarkStoryViewedResponse";
        deprecated = false;
      };
      "ReactToStory" = {
        camelName = "reactToStory";
        fullName = "tokuly.notes.v1.StoryService/ReactToStory";
        path = "/tokuly.notes.v1.StoryService/ReactToStory";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.ReactToStoryRequest";
        responseType = "tokuly.notes.v1.ReactToStoryResponse";
        deprecated = false;
      };
      "RemoveStoryReaction" = {
        camelName = "removeStoryReaction";
        fullName = "tokuly.notes.v1.StoryService/RemoveStoryReaction";
        path = "/tokuly.notes.v1.StoryService/RemoveStoryReaction";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.RemoveStoryReactionRequest";
        responseType = "tokuly.notes.v1.RemoveStoryReactionResponse";
        deprecated = false;
      };
      "ReorderHighlights" = {
        camelName = "reorderHighlights";
        fullName = "tokuly.notes.v1.StoryService/ReorderHighlights";
        path = "/tokuly.notes.v1.StoryService/ReorderHighlights";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.ReorderHighlightsRequest";
        responseType = "tokuly.notes.v1.ReorderHighlightsResponse";
        deprecated = false;
      };
      "UpdateHighlight" = {
        camelName = "updateHighlight";
        fullName = "tokuly.notes.v1.StoryService/UpdateHighlight";
        path = "/tokuly.notes.v1.StoryService/UpdateHighlight";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notes.v1.UpdateHighlightRequest";
        responseType = "tokuly.notes.v1.UpdateHighlightResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.notify.v1.InboxService" = {
    domain = "notify";
    version = "v1";
    methods = {
      "ClearNotifications" = {
        camelName = "clearNotifications";
        fullName = "tokuly.notify.v1.InboxService/ClearNotifications";
        path = "/tokuly.notify.v1.InboxService/ClearNotifications";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notify.v1.ClearNotificationsRequest";
        responseType = "tokuly.notify.v1.ClearNotificationsResponse";
        deprecated = false;
      };
      "DeleteNotifications" = {
        camelName = "deleteNotifications";
        fullName = "tokuly.notify.v1.InboxService/DeleteNotifications";
        path = "/tokuly.notify.v1.InboxService/DeleteNotifications";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notify.v1.DeleteNotificationsRequest";
        responseType = "tokuly.notify.v1.DeleteNotificationsResponse";
        deprecated = false;
      };
      "GetUnreadCount" = {
        camelName = "getUnreadCount";
        fullName = "tokuly.notify.v1.InboxService/GetUnreadCount";
        path = "/tokuly.notify.v1.InboxService/GetUnreadCount";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notify.v1.GetUnreadCountRequest";
        responseType = "tokuly.notify.v1.GetUnreadCountResponse";
        deprecated = false;
      };
      "ListNotifications" = {
        camelName = "listNotifications";
        fullName = "tokuly.notify.v1.InboxService/ListNotifications";
        path = "/tokuly.notify.v1.InboxService/ListNotifications";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notify.v1.ListNotificationsRequest";
        responseType = "tokuly.notify.v1.ListNotificationsResponse";
        deprecated = false;
      };
      "MarkRead" = {
        camelName = "markRead";
        fullName = "tokuly.notify.v1.InboxService/MarkRead";
        path = "/tokuly.notify.v1.InboxService/MarkRead";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notify.v1.MarkReadRequest";
        responseType = "tokuly.notify.v1.MarkReadResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.notify.v1.PreferencesService" = {
    domain = "notify";
    version = "v1";
    methods = {
      "GetPreferences" = {
        camelName = "getPreferences";
        fullName = "tokuly.notify.v1.PreferencesService/GetPreferences";
        path = "/tokuly.notify.v1.PreferencesService/GetPreferences";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notify.v1.GetPreferencesRequest";
        responseType = "tokuly.notify.v1.GetPreferencesResponse";
        deprecated = false;
      };
      "ListMutedUsers" = {
        camelName = "listMutedUsers";
        fullName = "tokuly.notify.v1.PreferencesService/ListMutedUsers";
        path = "/tokuly.notify.v1.PreferencesService/ListMutedUsers";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notify.v1.ListMutedUsersRequest";
        responseType = "tokuly.notify.v1.ListMutedUsersResponse";
        deprecated = false;
      };
      "MuteUser" = {
        camelName = "muteUser";
        fullName = "tokuly.notify.v1.PreferencesService/MuteUser";
        path = "/tokuly.notify.v1.PreferencesService/MuteUser";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notify.v1.MuteUserRequest";
        responseType = "tokuly.notify.v1.MuteUserResponse";
        deprecated = false;
      };
      "PausePush" = {
        camelName = "pausePush";
        fullName = "tokuly.notify.v1.PreferencesService/PausePush";
        path = "/tokuly.notify.v1.PreferencesService/PausePush";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notify.v1.PausePushRequest";
        responseType = "tokuly.notify.v1.PausePushResponse";
        deprecated = false;
      };
      "ResumePush" = {
        camelName = "resumePush";
        fullName = "tokuly.notify.v1.PreferencesService/ResumePush";
        path = "/tokuly.notify.v1.PreferencesService/ResumePush";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notify.v1.ResumePushRequest";
        responseType = "tokuly.notify.v1.ResumePushResponse";
        deprecated = false;
      };
      "UnmuteUser" = {
        camelName = "unmuteUser";
        fullName = "tokuly.notify.v1.PreferencesService/UnmuteUser";
        path = "/tokuly.notify.v1.PreferencesService/UnmuteUser";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notify.v1.UnmuteUserRequest";
        responseType = "tokuly.notify.v1.UnmuteUserResponse";
        deprecated = false;
      };
      "UpdatePreferences" = {
        camelName = "updatePreferences";
        fullName = "tokuly.notify.v1.PreferencesService/UpdatePreferences";
        path = "/tokuly.notify.v1.PreferencesService/UpdatePreferences";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notify.v1.UpdatePreferencesRequest";
        responseType = "tokuly.notify.v1.UpdatePreferencesResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.notify.v1.PushService" = {
    domain = "notify";
    version = "v1";
    methods = {
      "GetPushConfig" = {
        camelName = "getPushConfig";
        fullName = "tokuly.notify.v1.PushService/GetPushConfig";
        path = "/tokuly.notify.v1.PushService/GetPushConfig";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notify.v1.GetPushConfigRequest";
        responseType = "tokuly.notify.v1.GetPushConfigResponse";
        deprecated = false;
      };
      "ListDevices" = {
        camelName = "listDevices";
        fullName = "tokuly.notify.v1.PushService/ListDevices";
        path = "/tokuly.notify.v1.PushService/ListDevices";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notify.v1.ListDevicesRequest";
        responseType = "tokuly.notify.v1.ListDevicesResponse";
        deprecated = false;
      };
      "RegisterDevice" = {
        camelName = "registerDevice";
        fullName = "tokuly.notify.v1.PushService/RegisterDevice";
        path = "/tokuly.notify.v1.PushService/RegisterDevice";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notify.v1.RegisterDeviceRequest";
        responseType = "tokuly.notify.v1.RegisterDeviceResponse";
        deprecated = false;
      };
      "SendTestPush" = {
        camelName = "sendTestPush";
        fullName = "tokuly.notify.v1.PushService/SendTestPush";
        path = "/tokuly.notify.v1.PushService/SendTestPush";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notify.v1.SendTestPushRequest";
        responseType = "tokuly.notify.v1.SendTestPushResponse";
        deprecated = false;
      };
      "UnregisterDevice" = {
        camelName = "unregisterDevice";
        fullName = "tokuly.notify.v1.PushService/UnregisterDevice";
        path = "/tokuly.notify.v1.PushService/UnregisterDevice";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.notify.v1.UnregisterDeviceRequest";
        responseType = "tokuly.notify.v1.UnregisterDeviceResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.plans.v1.AnniversaryService" = {
    domain = "plans";
    version = "v1";
    methods = {
      "CreateCountdown" = {
        camelName = "createCountdown";
        fullName = "tokuly.plans.v1.AnniversaryService/CreateCountdown";
        path = "/tokuly.plans.v1.AnniversaryService/CreateCountdown";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.plans.v1.CreateCountdownRequest";
        responseType = "tokuly.plans.v1.CreateCountdownResponse";
        deprecated = false;
      };
      "DeleteCountdown" = {
        camelName = "deleteCountdown";
        fullName = "tokuly.plans.v1.AnniversaryService/DeleteCountdown";
        path = "/tokuly.plans.v1.AnniversaryService/DeleteCountdown";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.plans.v1.DeleteCountdownRequest";
        responseType = "tokuly.plans.v1.DeleteCountdownResponse";
        deprecated = false;
      };
      "EndAnniversary" = {
        camelName = "endAnniversary";
        fullName = "tokuly.plans.v1.AnniversaryService/EndAnniversary";
        path = "/tokuly.plans.v1.AnniversaryService/EndAnniversary";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.plans.v1.EndAnniversaryRequest";
        responseType = "tokuly.plans.v1.EndAnniversaryResponse";
        deprecated = false;
      };
      "GetCountdown" = {
        camelName = "getCountdown";
        fullName = "tokuly.plans.v1.AnniversaryService/GetCountdown";
        path = "/tokuly.plans.v1.AnniversaryService/GetCountdown";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.plans.v1.GetCountdownRequest";
        responseType = "tokuly.plans.v1.GetCountdownResponse";
        deprecated = false;
      };
      "GetPlansSettings" = {
        camelName = "getPlansSettings";
        fullName = "tokuly.plans.v1.AnniversaryService/GetPlansSettings";
        path = "/tokuly.plans.v1.AnniversaryService/GetPlansSettings";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.plans.v1.GetPlansSettingsRequest";
        responseType = "tokuly.plans.v1.GetPlansSettingsResponse";
        deprecated = false;
      };
      "InviteCouple" = {
        camelName = "inviteCouple";
        fullName = "tokuly.plans.v1.AnniversaryService/InviteCouple";
        path = "/tokuly.plans.v1.AnniversaryService/InviteCouple";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.plans.v1.InviteCoupleRequest";
        responseType = "tokuly.plans.v1.InviteCoupleResponse";
        deprecated = false;
      };
      "ListAnniversaries" = {
        camelName = "listAnniversaries";
        fullName = "tokuly.plans.v1.AnniversaryService/ListAnniversaries";
        path = "/tokuly.plans.v1.AnniversaryService/ListAnniversaries";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.plans.v1.ListAnniversariesRequest";
        responseType = "tokuly.plans.v1.ListAnniversariesResponse";
        deprecated = false;
      };
      "ListBirthdays" = {
        camelName = "listBirthdays";
        fullName = "tokuly.plans.v1.AnniversaryService/ListBirthdays";
        path = "/tokuly.plans.v1.AnniversaryService/ListBirthdays";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.plans.v1.ListBirthdaysRequest";
        responseType = "tokuly.plans.v1.ListBirthdaysResponse";
        deprecated = false;
      };
      "ListCountdowns" = {
        camelName = "listCountdowns";
        fullName = "tokuly.plans.v1.AnniversaryService/ListCountdowns";
        path = "/tokuly.plans.v1.AnniversaryService/ListCountdowns";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.plans.v1.ListCountdownsRequest";
        responseType = "tokuly.plans.v1.ListCountdownsResponse";
        deprecated = false;
      };
      "RespondCoupleInvite" = {
        camelName = "respondCoupleInvite";
        fullName = "tokuly.plans.v1.AnniversaryService/RespondCoupleInvite";
        path = "/tokuly.plans.v1.AnniversaryService/RespondCoupleInvite";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.plans.v1.RespondCoupleInviteRequest";
        responseType = "tokuly.plans.v1.RespondCoupleInviteResponse";
        deprecated = false;
      };
      "StartFriendshipCounter" = {
        camelName = "startFriendshipCounter";
        fullName = "tokuly.plans.v1.AnniversaryService/StartFriendshipCounter";
        path = "/tokuly.plans.v1.AnniversaryService/StartFriendshipCounter";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.plans.v1.StartFriendshipCounterRequest";
        responseType = "tokuly.plans.v1.StartFriendshipCounterResponse";
        deprecated = false;
      };
      "UpdateAnniversary" = {
        camelName = "updateAnniversary";
        fullName = "tokuly.plans.v1.AnniversaryService/UpdateAnniversary";
        path = "/tokuly.plans.v1.AnniversaryService/UpdateAnniversary";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.plans.v1.UpdateAnniversaryRequest";
        responseType = "tokuly.plans.v1.UpdateAnniversaryResponse";
        deprecated = false;
      };
      "UpdateCountdown" = {
        camelName = "updateCountdown";
        fullName = "tokuly.plans.v1.AnniversaryService/UpdateCountdown";
        path = "/tokuly.plans.v1.AnniversaryService/UpdateCountdown";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.plans.v1.UpdateCountdownRequest";
        responseType = "tokuly.plans.v1.UpdateCountdownResponse";
        deprecated = false;
      };
      "UpdatePlansSettings" = {
        camelName = "updatePlansSettings";
        fullName = "tokuly.plans.v1.AnniversaryService/UpdatePlansSettings";
        path = "/tokuly.plans.v1.AnniversaryService/UpdatePlansSettings";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.plans.v1.UpdatePlansSettingsRequest";
        responseType = "tokuly.plans.v1.UpdatePlansSettingsResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.plans.v1.CalendarService" = {
    domain = "plans";
    version = "v1";
    methods = {
      "GetCalendar" = {
        camelName = "getCalendar";
        fullName = "tokuly.plans.v1.CalendarService/GetCalendar";
        path = "/tokuly.plans.v1.CalendarService/GetCalendar";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.plans.v1.GetCalendarRequest";
        responseType = "tokuly.plans.v1.GetCalendarResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.plans.v1.FreeService" = {
    domain = "plans";
    version = "v1";
    methods = {
      "AnswerFreeStatus" = {
        camelName = "answerFreeStatus";
        fullName = "tokuly.plans.v1.FreeService/AnswerFreeStatus";
        path = "/tokuly.plans.v1.FreeService/AnswerFreeStatus";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.plans.v1.AnswerFreeStatusRequest";
        responseType = "tokuly.plans.v1.AnswerFreeStatusResponse";
        deprecated = false;
      };
      "ClearFreeStatus" = {
        camelName = "clearFreeStatus";
        fullName = "tokuly.plans.v1.FreeService/ClearFreeStatus";
        path = "/tokuly.plans.v1.FreeService/ClearFreeStatus";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.plans.v1.ClearFreeStatusRequest";
        responseType = "tokuly.plans.v1.ClearFreeStatusResponse";
        deprecated = false;
      };
      "GetFreeStatus" = {
        camelName = "getFreeStatus";
        fullName = "tokuly.plans.v1.FreeService/GetFreeStatus";
        path = "/tokuly.plans.v1.FreeService/GetFreeStatus";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.plans.v1.GetFreeStatusRequest";
        responseType = "tokuly.plans.v1.GetFreeStatusResponse";
        deprecated = false;
      };
      "ListFreeAlerts" = {
        camelName = "listFreeAlerts";
        fullName = "tokuly.plans.v1.FreeService/ListFreeAlerts";
        path = "/tokuly.plans.v1.FreeService/ListFreeAlerts";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.plans.v1.ListFreeAlertsRequest";
        responseType = "tokuly.plans.v1.ListFreeAlertsResponse";
        deprecated = false;
      };
      "ListFreeAnswers" = {
        camelName = "listFreeAnswers";
        fullName = "tokuly.plans.v1.FreeService/ListFreeAnswers";
        path = "/tokuly.plans.v1.FreeService/ListFreeAnswers";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.plans.v1.ListFreeAnswersRequest";
        responseType = "tokuly.plans.v1.ListFreeAnswersResponse";
        deprecated = false;
      };
      "ListFreeFriends" = {
        camelName = "listFreeFriends";
        fullName = "tokuly.plans.v1.FreeService/ListFreeFriends";
        path = "/tokuly.plans.v1.FreeService/ListFreeFriends";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.plans.v1.ListFreeFriendsRequest";
        responseType = "tokuly.plans.v1.ListFreeFriendsResponse";
        deprecated = false;
      };
      "SetFreeAlert" = {
        camelName = "setFreeAlert";
        fullName = "tokuly.plans.v1.FreeService/SetFreeAlert";
        path = "/tokuly.plans.v1.FreeService/SetFreeAlert";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.plans.v1.SetFreeAlertRequest";
        responseType = "tokuly.plans.v1.SetFreeAlertResponse";
        deprecated = false;
      };
      "SetFreeStatus" = {
        camelName = "setFreeStatus";
        fullName = "tokuly.plans.v1.FreeService/SetFreeStatus";
        path = "/tokuly.plans.v1.FreeService/SetFreeStatus";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.plans.v1.SetFreeStatusRequest";
        responseType = "tokuly.plans.v1.SetFreeStatusResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.plans.v1.PlanService" = {
    domain = "plans";
    version = "v1";
    methods = {
      "AddChecklistItem" = {
        camelName = "addChecklistItem";
        fullName = "tokuly.plans.v1.PlanService/AddChecklistItem";
        path = "/tokuly.plans.v1.PlanService/AddChecklistItem";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.plans.v1.AddChecklistItemRequest";
        responseType = "tokuly.plans.v1.AddChecklistItemResponse";
        deprecated = false;
      };
      "AddExpense" = {
        camelName = "addExpense";
        fullName = "tokuly.plans.v1.PlanService/AddExpense";
        path = "/tokuly.plans.v1.PlanService/AddExpense";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.plans.v1.AddExpenseRequest";
        responseType = "tokuly.plans.v1.AddExpenseResponse";
        deprecated = false;
      };
      "CancelPlan" = {
        camelName = "cancelPlan";
        fullName = "tokuly.plans.v1.PlanService/CancelPlan";
        path = "/tokuly.plans.v1.PlanService/CancelPlan";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.plans.v1.CancelPlanRequest";
        responseType = "tokuly.plans.v1.CancelPlanResponse";
        deprecated = false;
      };
      "CreatePlan" = {
        camelName = "createPlan";
        fullName = "tokuly.plans.v1.PlanService/CreatePlan";
        path = "/tokuly.plans.v1.PlanService/CreatePlan";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.plans.v1.CreatePlanRequest";
        responseType = "tokuly.plans.v1.CreatePlanResponse";
        deprecated = false;
      };
      "GetPlan" = {
        camelName = "getPlan";
        fullName = "tokuly.plans.v1.PlanService/GetPlan";
        path = "/tokuly.plans.v1.PlanService/GetPlan";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.plans.v1.GetPlanRequest";
        responseType = "tokuly.plans.v1.GetPlanResponse";
        deprecated = false;
      };
      "GetSplit" = {
        camelName = "getSplit";
        fullName = "tokuly.plans.v1.PlanService/GetSplit";
        path = "/tokuly.plans.v1.PlanService/GetSplit";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.plans.v1.GetSplitRequest";
        responseType = "tokuly.plans.v1.GetSplitResponse";
        deprecated = false;
      };
      "InviteToPlan" = {
        camelName = "inviteToPlan";
        fullName = "tokuly.plans.v1.PlanService/InviteToPlan";
        path = "/tokuly.plans.v1.PlanService/InviteToPlan";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.plans.v1.InviteToPlanRequest";
        responseType = "tokuly.plans.v1.InviteToPlanResponse";
        deprecated = false;
      };
      "LeavePlan" = {
        camelName = "leavePlan";
        fullName = "tokuly.plans.v1.PlanService/LeavePlan";
        path = "/tokuly.plans.v1.PlanService/LeavePlan";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.plans.v1.LeavePlanRequest";
        responseType = "tokuly.plans.v1.LeavePlanResponse";
        deprecated = false;
      };
      "ListExpenses" = {
        camelName = "listExpenses";
        fullName = "tokuly.plans.v1.PlanService/ListExpenses";
        path = "/tokuly.plans.v1.PlanService/ListExpenses";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.plans.v1.ListExpensesRequest";
        responseType = "tokuly.plans.v1.ListExpensesResponse";
        deprecated = false;
      };
      "ListPlans" = {
        camelName = "listPlans";
        fullName = "tokuly.plans.v1.PlanService/ListPlans";
        path = "/tokuly.plans.v1.PlanService/ListPlans";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.plans.v1.ListPlansRequest";
        responseType = "tokuly.plans.v1.ListPlansResponse";
        deprecated = false;
      };
      "RemoveChecklistItem" = {
        camelName = "removeChecklistItem";
        fullName = "tokuly.plans.v1.PlanService/RemoveChecklistItem";
        path = "/tokuly.plans.v1.PlanService/RemoveChecklistItem";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.plans.v1.RemoveChecklistItemRequest";
        responseType = "tokuly.plans.v1.RemoveChecklistItemResponse";
        deprecated = false;
      };
      "RemoveExpense" = {
        camelName = "removeExpense";
        fullName = "tokuly.plans.v1.PlanService/RemoveExpense";
        path = "/tokuly.plans.v1.PlanService/RemoveExpense";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.plans.v1.RemoveExpenseRequest";
        responseType = "tokuly.plans.v1.RemoveExpenseResponse";
        deprecated = false;
      };
      "RemovePlanParticipant" = {
        camelName = "removePlanParticipant";
        fullName = "tokuly.plans.v1.PlanService/RemovePlanParticipant";
        path = "/tokuly.plans.v1.PlanService/RemovePlanParticipant";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.plans.v1.RemovePlanParticipantRequest";
        responseType = "tokuly.plans.v1.RemovePlanParticipantResponse";
        deprecated = false;
      };
      "RemoveSettlement" = {
        camelName = "removeSettlement";
        fullName = "tokuly.plans.v1.PlanService/RemoveSettlement";
        path = "/tokuly.plans.v1.PlanService/RemoveSettlement";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.plans.v1.RemoveSettlementRequest";
        responseType = "tokuly.plans.v1.RemoveSettlementResponse";
        deprecated = false;
      };
      "RespondToPlan" = {
        camelName = "respondToPlan";
        fullName = "tokuly.plans.v1.PlanService/RespondToPlan";
        path = "/tokuly.plans.v1.PlanService/RespondToPlan";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.plans.v1.RespondToPlanRequest";
        responseType = "tokuly.plans.v1.RespondToPlanResponse";
        deprecated = false;
      };
      "SetPlanRole" = {
        camelName = "setPlanRole";
        fullName = "tokuly.plans.v1.PlanService/SetPlanRole";
        path = "/tokuly.plans.v1.PlanService/SetPlanRole";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.plans.v1.SetPlanRoleRequest";
        responseType = "tokuly.plans.v1.SetPlanRoleResponse";
        deprecated = false;
      };
      "SettleTransfer" = {
        camelName = "settleTransfer";
        fullName = "tokuly.plans.v1.PlanService/SettleTransfer";
        path = "/tokuly.plans.v1.PlanService/SettleTransfer";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.plans.v1.SettleTransferRequest";
        responseType = "tokuly.plans.v1.SettleTransferResponse";
        deprecated = false;
      };
      "UpdateChecklistItem" = {
        camelName = "updateChecklistItem";
        fullName = "tokuly.plans.v1.PlanService/UpdateChecklistItem";
        path = "/tokuly.plans.v1.PlanService/UpdateChecklistItem";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.plans.v1.UpdateChecklistItemRequest";
        responseType = "tokuly.plans.v1.UpdateChecklistItemResponse";
        deprecated = false;
      };
      "UpdateExpense" = {
        camelName = "updateExpense";
        fullName = "tokuly.plans.v1.PlanService/UpdateExpense";
        path = "/tokuly.plans.v1.PlanService/UpdateExpense";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.plans.v1.UpdateExpenseRequest";
        responseType = "tokuly.plans.v1.UpdateExpenseResponse";
        deprecated = false;
      };
      "UpdatePlan" = {
        camelName = "updatePlan";
        fullName = "tokuly.plans.v1.PlanService/UpdatePlan";
        path = "/tokuly.plans.v1.PlanService/UpdatePlan";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.plans.v1.UpdatePlanRequest";
        responseType = "tokuly.plans.v1.UpdatePlanResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.plans.v1.PollService" = {
    domain = "plans";
    version = "v1";
    methods = {
      "AnswerPoll" = {
        camelName = "answerPoll";
        fullName = "tokuly.plans.v1.PollService/AnswerPoll";
        path = "/tokuly.plans.v1.PollService/AnswerPoll";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.plans.v1.AnswerPollRequest";
        responseType = "tokuly.plans.v1.AnswerPollResponse";
        deprecated = false;
      };
      "ClosePoll" = {
        camelName = "closePoll";
        fullName = "tokuly.plans.v1.PollService/ClosePoll";
        path = "/tokuly.plans.v1.PollService/ClosePoll";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.plans.v1.ClosePollRequest";
        responseType = "tokuly.plans.v1.ClosePollResponse";
        deprecated = false;
      };
      "CreatePoll" = {
        camelName = "createPoll";
        fullName = "tokuly.plans.v1.PollService/CreatePoll";
        path = "/tokuly.plans.v1.PollService/CreatePoll";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.plans.v1.CreatePollRequest";
        responseType = "tokuly.plans.v1.CreatePollResponse";
        deprecated = false;
      };
      "DeletePoll" = {
        camelName = "deletePoll";
        fullName = "tokuly.plans.v1.PollService/DeletePoll";
        path = "/tokuly.plans.v1.PollService/DeletePoll";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.plans.v1.DeletePollRequest";
        responseType = "tokuly.plans.v1.DeletePollResponse";
        deprecated = false;
      };
      "FinalizePoll" = {
        camelName = "finalizePoll";
        fullName = "tokuly.plans.v1.PollService/FinalizePoll";
        path = "/tokuly.plans.v1.PollService/FinalizePoll";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.plans.v1.FinalizePollRequest";
        responseType = "tokuly.plans.v1.FinalizePollResponse";
        deprecated = false;
      };
      "GetPoll" = {
        camelName = "getPoll";
        fullName = "tokuly.plans.v1.PollService/GetPoll";
        path = "/tokuly.plans.v1.PollService/GetPoll";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.plans.v1.GetPollRequest";
        responseType = "tokuly.plans.v1.GetPollResponse";
        deprecated = false;
      };
      "InviteToPoll" = {
        camelName = "inviteToPoll";
        fullName = "tokuly.plans.v1.PollService/InviteToPoll";
        path = "/tokuly.plans.v1.PollService/InviteToPoll";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.plans.v1.InviteToPollRequest";
        responseType = "tokuly.plans.v1.InviteToPollResponse";
        deprecated = false;
      };
      "LeavePoll" = {
        camelName = "leavePoll";
        fullName = "tokuly.plans.v1.PollService/LeavePoll";
        path = "/tokuly.plans.v1.PollService/LeavePoll";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.plans.v1.LeavePollRequest";
        responseType = "tokuly.plans.v1.LeavePollResponse";
        deprecated = false;
      };
      "ListPolls" = {
        camelName = "listPolls";
        fullName = "tokuly.plans.v1.PollService/ListPolls";
        path = "/tokuly.plans.v1.PollService/ListPolls";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.plans.v1.ListPollsRequest";
        responseType = "tokuly.plans.v1.ListPollsResponse";
        deprecated = false;
      };
      "RemindPollParticipants" = {
        camelName = "remindPollParticipants";
        fullName = "tokuly.plans.v1.PollService/RemindPollParticipants";
        path = "/tokuly.plans.v1.PollService/RemindPollParticipants";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.plans.v1.RemindPollParticipantsRequest";
        responseType = "tokuly.plans.v1.RemindPollParticipantsResponse";
        deprecated = false;
      };
      "RemovePollParticipant" = {
        camelName = "removePollParticipant";
        fullName = "tokuly.plans.v1.PollService/RemovePollParticipant";
        path = "/tokuly.plans.v1.PollService/RemovePollParticipant";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.plans.v1.RemovePollParticipantRequest";
        responseType = "tokuly.plans.v1.RemovePollParticipantResponse";
        deprecated = false;
      };
      "ReopenPoll" = {
        camelName = "reopenPoll";
        fullName = "tokuly.plans.v1.PollService/ReopenPoll";
        path = "/tokuly.plans.v1.PollService/ReopenPoll";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.plans.v1.ReopenPollRequest";
        responseType = "tokuly.plans.v1.ReopenPollResponse";
        deprecated = false;
      };
      "UpdatePoll" = {
        camelName = "updatePoll";
        fullName = "tokuly.plans.v1.PollService/UpdatePoll";
        path = "/tokuly.plans.v1.PollService/UpdatePoll";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.plans.v1.UpdatePollRequest";
        responseType = "tokuly.plans.v1.UpdatePollResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.quest.v1.BadgeService" = {
    domain = "quest";
    version = "v1";
    methods = {
      "GetBadge" = {
        camelName = "getBadge";
        fullName = "tokuly.quest.v1.BadgeService/GetBadge";
        path = "/tokuly.quest.v1.BadgeService/GetBadge";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.quest.v1.GetBadgeRequest";
        responseType = "tokuly.quest.v1.GetBadgeResponse";
        deprecated = false;
      };
      "ListBadgeCatalog" = {
        camelName = "listBadgeCatalog";
        fullName = "tokuly.quest.v1.BadgeService/ListBadgeCatalog";
        path = "/tokuly.quest.v1.BadgeService/ListBadgeCatalog";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.quest.v1.ListBadgeCatalogRequest";
        responseType = "tokuly.quest.v1.ListBadgeCatalogResponse";
        deprecated = false;
      };
      "ListUserBadges" = {
        camelName = "listUserBadges";
        fullName = "tokuly.quest.v1.BadgeService/ListUserBadges";
        path = "/tokuly.quest.v1.BadgeService/ListUserBadges";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.quest.v1.ListUserBadgesRequest";
        responseType = "tokuly.quest.v1.ListUserBadgesResponse";
        deprecated = false;
      };
      "SetShowcase" = {
        camelName = "setShowcase";
        fullName = "tokuly.quest.v1.BadgeService/SetShowcase";
        path = "/tokuly.quest.v1.BadgeService/SetShowcase";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.quest.v1.SetShowcaseRequest";
        responseType = "tokuly.quest.v1.SetShowcaseResponse";
        deprecated = false;
      };
      "SetTitle" = {
        camelName = "setTitle";
        fullName = "tokuly.quest.v1.BadgeService/SetTitle";
        path = "/tokuly.quest.v1.BadgeService/SetTitle";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.quest.v1.SetTitleRequest";
        responseType = "tokuly.quest.v1.SetTitleResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.quest.v1.LeaderboardService" = {
    domain = "quest";
    version = "v1";
    methods = {
      "GetLeaderboard" = {
        camelName = "getLeaderboard";
        fullName = "tokuly.quest.v1.LeaderboardService/GetLeaderboard";
        path = "/tokuly.quest.v1.LeaderboardService/GetLeaderboard";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.quest.v1.GetLeaderboardRequest";
        responseType = "tokuly.quest.v1.GetLeaderboardResponse";
        deprecated = false;
      };
      "GetSeason" = {
        camelName = "getSeason";
        fullName = "tokuly.quest.v1.LeaderboardService/GetSeason";
        path = "/tokuly.quest.v1.LeaderboardService/GetSeason";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.quest.v1.GetSeasonRequest";
        responseType = "tokuly.quest.v1.GetSeasonResponse";
        deprecated = false;
      };
      "ListLeaderboards" = {
        camelName = "listLeaderboards";
        fullName = "tokuly.quest.v1.LeaderboardService/ListLeaderboards";
        path = "/tokuly.quest.v1.LeaderboardService/ListLeaderboards";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.quest.v1.ListLeaderboardsRequest";
        responseType = "tokuly.quest.v1.ListLeaderboardsResponse";
        deprecated = false;
      };
      "ListSeasonResults" = {
        camelName = "listSeasonResults";
        fullName = "tokuly.quest.v1.LeaderboardService/ListSeasonResults";
        path = "/tokuly.quest.v1.LeaderboardService/ListSeasonResults";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.quest.v1.ListSeasonResultsRequest";
        responseType = "tokuly.quest.v1.ListSeasonResultsResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.quest.v1.MissionService" = {
    domain = "quest";
    version = "v1";
    methods = {
      "ClaimMission" = {
        camelName = "claimMission";
        fullName = "tokuly.quest.v1.MissionService/ClaimMission";
        path = "/tokuly.quest.v1.MissionService/ClaimMission";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.quest.v1.ClaimMissionRequest";
        responseType = "tokuly.quest.v1.ClaimMissionResponse";
        deprecated = false;
      };
      "ListMissions" = {
        camelName = "listMissions";
        fullName = "tokuly.quest.v1.MissionService/ListMissions";
        path = "/tokuly.quest.v1.MissionService/ListMissions";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.quest.v1.ListMissionsRequest";
        responseType = "tokuly.quest.v1.ListMissionsResponse";
        deprecated = false;
      };
      "RerollMission" = {
        camelName = "rerollMission";
        fullName = "tokuly.quest.v1.MissionService/RerollMission";
        path = "/tokuly.quest.v1.MissionService/RerollMission";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.quest.v1.RerollMissionRequest";
        responseType = "tokuly.quest.v1.RerollMissionResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.quest.v1.QuestAdminService" = {
    domain = "quest";
    version = "v1";
    methods = {
      "AwardBadge" = {
        camelName = "awardBadge";
        fullName = "tokuly.quest.v1.QuestAdminService/AwardBadge";
        path = "/tokuly.quest.v1.QuestAdminService/AwardBadge";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.quest.v1.AwardBadgeRequest";
        responseType = "tokuly.quest.v1.AwardBadgeResponse";
        deprecated = false;
      };
      "ListBadgeActions" = {
        camelName = "listBadgeActions";
        fullName = "tokuly.quest.v1.QuestAdminService/ListBadgeActions";
        path = "/tokuly.quest.v1.QuestAdminService/ListBadgeActions";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.quest.v1.ListBadgeActionsRequest";
        responseType = "tokuly.quest.v1.ListBadgeActionsResponse";
        deprecated = false;
      };
      "RevokeBadge" = {
        camelName = "revokeBadge";
        fullName = "tokuly.quest.v1.QuestAdminService/RevokeBadge";
        path = "/tokuly.quest.v1.QuestAdminService/RevokeBadge";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.quest.v1.RevokeBadgeRequest";
        responseType = "tokuly.quest.v1.RevokeBadgeResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.quest.v1.QuestService" = {
    domain = "quest";
    version = "v1";
    methods = {
      "GetPreferences" = {
        camelName = "getPreferences";
        fullName = "tokuly.quest.v1.QuestService/GetPreferences";
        path = "/tokuly.quest.v1.QuestService/GetPreferences";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.quest.v1.GetPreferencesRequest";
        responseType = "tokuly.quest.v1.GetPreferencesResponse";
        deprecated = false;
      };
      "GetProfile" = {
        camelName = "getProfile";
        fullName = "tokuly.quest.v1.QuestService/GetProfile";
        path = "/tokuly.quest.v1.QuestService/GetProfile";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.quest.v1.GetProfileRequest";
        responseType = "tokuly.quest.v1.GetProfileResponse";
        deprecated = false;
      };
      "GetProgress" = {
        camelName = "getProgress";
        fullName = "tokuly.quest.v1.QuestService/GetProgress";
        path = "/tokuly.quest.v1.QuestService/GetProgress";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.quest.v1.GetProgressRequest";
        responseType = "tokuly.quest.v1.GetProgressResponse";
        deprecated = false;
      };
      "ListEarningRules" = {
        camelName = "listEarningRules";
        fullName = "tokuly.quest.v1.QuestService/ListEarningRules";
        path = "/tokuly.quest.v1.QuestService/ListEarningRules";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.quest.v1.ListEarningRulesRequest";
        responseType = "tokuly.quest.v1.ListEarningRulesResponse";
        deprecated = false;
      };
      "ListXpHistory" = {
        camelName = "listXpHistory";
        fullName = "tokuly.quest.v1.QuestService/ListXpHistory";
        path = "/tokuly.quest.v1.QuestService/ListXpHistory";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.quest.v1.ListXpHistoryRequest";
        responseType = "tokuly.quest.v1.ListXpHistoryResponse";
        deprecated = false;
      };
      "UpdatePreferences" = {
        camelName = "updatePreferences";
        fullName = "tokuly.quest.v1.QuestService/UpdatePreferences";
        path = "/tokuly.quest.v1.QuestService/UpdatePreferences";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.quest.v1.UpdatePreferencesRequest";
        responseType = "tokuly.quest.v1.UpdatePreferencesResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.quest.v1.StreakService" = {
    domain = "quest";
    version = "v1";
    methods = {
      "GetStreak" = {
        camelName = "getStreak";
        fullName = "tokuly.quest.v1.StreakService/GetStreak";
        path = "/tokuly.quest.v1.StreakService/GetStreak";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.quest.v1.GetStreakRequest";
        responseType = "tokuly.quest.v1.GetStreakResponse";
        deprecated = false;
      };
      "ListStreaks" = {
        camelName = "listStreaks";
        fullName = "tokuly.quest.v1.StreakService/ListStreaks";
        path = "/tokuly.quest.v1.StreakService/ListStreaks";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.quest.v1.ListStreaksRequest";
        responseType = "tokuly.quest.v1.ListStreaksResponse";
        deprecated = false;
      };
      "RestoreStreak" = {
        camelName = "restoreStreak";
        fullName = "tokuly.quest.v1.StreakService/RestoreStreak";
        path = "/tokuly.quest.v1.StreakService/RestoreStreak";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.quest.v1.RestoreStreakRequest";
        responseType = "tokuly.quest.v1.RestoreStreakResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.realtime.v1.RealtimeService" = {
    domain = "realtime";
    version = "v1";
    methods = {
      "GetEndpoints" = {
        camelName = "getEndpoints";
        fullName = "tokuly.realtime.v1.RealtimeService/GetEndpoints";
        path = "/tokuly.realtime.v1.RealtimeService/GetEndpoints";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.realtime.v1.GetEndpointsRequest";
        responseType = "tokuly.realtime.v1.GetEndpointsResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.school.v1.AssignmentService" = {
    domain = "school";
    version = "v1";
    methods = {
      "CreateAssignment" = {
        camelName = "createAssignment";
        fullName = "tokuly.school.v1.AssignmentService/CreateAssignment";
        path = "/tokuly.school.v1.AssignmentService/CreateAssignment";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.school.v1.CreateAssignmentRequest";
        responseType = "tokuly.school.v1.CreateAssignmentResponse";
        deprecated = false;
      };
      "DeleteAssignment" = {
        camelName = "deleteAssignment";
        fullName = "tokuly.school.v1.AssignmentService/DeleteAssignment";
        path = "/tokuly.school.v1.AssignmentService/DeleteAssignment";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.school.v1.DeleteAssignmentRequest";
        responseType = "tokuly.school.v1.DeleteAssignmentResponse";
        deprecated = false;
      };
      "ListAssignments" = {
        camelName = "listAssignments";
        fullName = "tokuly.school.v1.AssignmentService/ListAssignments";
        path = "/tokuly.school.v1.AssignmentService/ListAssignments";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.school.v1.ListAssignmentsRequest";
        responseType = "tokuly.school.v1.ListAssignmentsResponse";
        deprecated = false;
      };
      "UpdateAssignment" = {
        camelName = "updateAssignment";
        fullName = "tokuly.school.v1.AssignmentService/UpdateAssignment";
        path = "/tokuly.school.v1.AssignmentService/UpdateAssignment";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.school.v1.UpdateAssignmentRequest";
        responseType = "tokuly.school.v1.UpdateAssignmentResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.school.v1.ExamService" = {
    domain = "school";
    version = "v1";
    methods = {
      "CreateExam" = {
        camelName = "createExam";
        fullName = "tokuly.school.v1.ExamService/CreateExam";
        path = "/tokuly.school.v1.ExamService/CreateExam";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.school.v1.CreateExamRequest";
        responseType = "tokuly.school.v1.CreateExamResponse";
        deprecated = false;
      };
      "DeleteExam" = {
        camelName = "deleteExam";
        fullName = "tokuly.school.v1.ExamService/DeleteExam";
        path = "/tokuly.school.v1.ExamService/DeleteExam";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.school.v1.DeleteExamRequest";
        responseType = "tokuly.school.v1.DeleteExamResponse";
        deprecated = false;
      };
      "DeleteExamSubject" = {
        camelName = "deleteExamSubject";
        fullName = "tokuly.school.v1.ExamService/DeleteExamSubject";
        path = "/tokuly.school.v1.ExamService/DeleteExamSubject";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.school.v1.DeleteExamSubjectRequest";
        responseType = "tokuly.school.v1.DeleteExamSubjectResponse";
        deprecated = false;
      };
      "GetExam" = {
        camelName = "getExam";
        fullName = "tokuly.school.v1.ExamService/GetExam";
        path = "/tokuly.school.v1.ExamService/GetExam";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.school.v1.GetExamRequest";
        responseType = "tokuly.school.v1.GetExamResponse";
        deprecated = false;
      };
      "ListExams" = {
        camelName = "listExams";
        fullName = "tokuly.school.v1.ExamService/ListExams";
        path = "/tokuly.school.v1.ExamService/ListExams";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.school.v1.ListExamsRequest";
        responseType = "tokuly.school.v1.ListExamsResponse";
        deprecated = false;
      };
      "PutExamSubject" = {
        camelName = "putExamSubject";
        fullName = "tokuly.school.v1.ExamService/PutExamSubject";
        path = "/tokuly.school.v1.ExamService/PutExamSubject";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.school.v1.PutExamSubjectRequest";
        responseType = "tokuly.school.v1.PutExamSubjectResponse";
        deprecated = false;
      };
      "SetExamResult" = {
        camelName = "setExamResult";
        fullName = "tokuly.school.v1.ExamService/SetExamResult";
        path = "/tokuly.school.v1.ExamService/SetExamResult";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.school.v1.SetExamResultRequest";
        responseType = "tokuly.school.v1.SetExamResultResponse";
        deprecated = false;
      };
      "UpdateExam" = {
        camelName = "updateExam";
        fullName = "tokuly.school.v1.ExamService/UpdateExam";
        path = "/tokuly.school.v1.ExamService/UpdateExam";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.school.v1.UpdateExamRequest";
        responseType = "tokuly.school.v1.UpdateExamResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.school.v1.SchoolService" = {
    domain = "school";
    version = "v1";
    methods = {
      "GetSchoolSettings" = {
        camelName = "getSchoolSettings";
        fullName = "tokuly.school.v1.SchoolService/GetSchoolSettings";
        path = "/tokuly.school.v1.SchoolService/GetSchoolSettings";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.school.v1.GetSchoolSettingsRequest";
        responseType = "tokuly.school.v1.GetSchoolSettingsResponse";
        deprecated = false;
      };
      "UpdateSchoolSettings" = {
        camelName = "updateSchoolSettings";
        fullName = "tokuly.school.v1.SchoolService/UpdateSchoolSettings";
        path = "/tokuly.school.v1.SchoolService/UpdateSchoolSettings";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.school.v1.UpdateSchoolSettingsRequest";
        responseType = "tokuly.school.v1.UpdateSchoolSettingsResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.school.v1.StudyRoomService" = {
    domain = "school";
    version = "v1";
    methods = {
      "CloseStudyRoom" = {
        camelName = "closeStudyRoom";
        fullName = "tokuly.school.v1.StudyRoomService/CloseStudyRoom";
        path = "/tokuly.school.v1.StudyRoomService/CloseStudyRoom";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.school.v1.CloseStudyRoomRequest";
        responseType = "tokuly.school.v1.CloseStudyRoomResponse";
        deprecated = false;
      };
      "ControlStudyRoomTimer" = {
        camelName = "controlStudyRoomTimer";
        fullName = "tokuly.school.v1.StudyRoomService/ControlStudyRoomTimer";
        path = "/tokuly.school.v1.StudyRoomService/ControlStudyRoomTimer";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.school.v1.ControlStudyRoomTimerRequest";
        responseType = "tokuly.school.v1.ControlStudyRoomTimerResponse";
        deprecated = false;
      };
      "CreateStudyRoom" = {
        camelName = "createStudyRoom";
        fullName = "tokuly.school.v1.StudyRoomService/CreateStudyRoom";
        path = "/tokuly.school.v1.StudyRoomService/CreateStudyRoom";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.school.v1.CreateStudyRoomRequest";
        responseType = "tokuly.school.v1.CreateStudyRoomResponse";
        deprecated = false;
      };
      "GetStudyRoom" = {
        camelName = "getStudyRoom";
        fullName = "tokuly.school.v1.StudyRoomService/GetStudyRoom";
        path = "/tokuly.school.v1.StudyRoomService/GetStudyRoom";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.school.v1.GetStudyRoomRequest";
        responseType = "tokuly.school.v1.GetStudyRoomResponse";
        deprecated = false;
      };
      "InviteToStudyRoom" = {
        camelName = "inviteToStudyRoom";
        fullName = "tokuly.school.v1.StudyRoomService/InviteToStudyRoom";
        path = "/tokuly.school.v1.StudyRoomService/InviteToStudyRoom";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.school.v1.InviteToStudyRoomRequest";
        responseType = "tokuly.school.v1.InviteToStudyRoomResponse";
        deprecated = false;
      };
      "JoinStudyRoom" = {
        camelName = "joinStudyRoom";
        fullName = "tokuly.school.v1.StudyRoomService/JoinStudyRoom";
        path = "/tokuly.school.v1.StudyRoomService/JoinStudyRoom";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.school.v1.JoinStudyRoomRequest";
        responseType = "tokuly.school.v1.JoinStudyRoomResponse";
        deprecated = false;
      };
      "LeaveStudyRoom" = {
        camelName = "leaveStudyRoom";
        fullName = "tokuly.school.v1.StudyRoomService/LeaveStudyRoom";
        path = "/tokuly.school.v1.StudyRoomService/LeaveStudyRoom";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.school.v1.LeaveStudyRoomRequest";
        responseType = "tokuly.school.v1.LeaveStudyRoomResponse";
        deprecated = false;
      };
      "ListStudyRooms" = {
        camelName = "listStudyRooms";
        fullName = "tokuly.school.v1.StudyRoomService/ListStudyRooms";
        path = "/tokuly.school.v1.StudyRoomService/ListStudyRooms";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.school.v1.ListStudyRoomsRequest";
        responseType = "tokuly.school.v1.ListStudyRoomsResponse";
        deprecated = false;
      };
      "RemoveStudyRoomMember" = {
        camelName = "removeStudyRoomMember";
        fullName = "tokuly.school.v1.StudyRoomService/RemoveStudyRoomMember";
        path = "/tokuly.school.v1.StudyRoomService/RemoveStudyRoomMember";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.school.v1.RemoveStudyRoomMemberRequest";
        responseType = "tokuly.school.v1.RemoveStudyRoomMemberResponse";
        deprecated = false;
      };
      "SendStudyRoomReaction" = {
        camelName = "sendStudyRoomReaction";
        fullName = "tokuly.school.v1.StudyRoomService/SendStudyRoomReaction";
        path = "/tokuly.school.v1.StudyRoomService/SendStudyRoomReaction";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.school.v1.SendStudyRoomReactionRequest";
        responseType = "tokuly.school.v1.SendStudyRoomReactionResponse";
        deprecated = false;
      };
      "SetStudyRoomSubject" = {
        camelName = "setStudyRoomSubject";
        fullName = "tokuly.school.v1.StudyRoomService/SetStudyRoomSubject";
        path = "/tokuly.school.v1.StudyRoomService/SetStudyRoomSubject";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.school.v1.SetStudyRoomSubjectRequest";
        responseType = "tokuly.school.v1.SetStudyRoomSubjectResponse";
        deprecated = false;
      };
      "UninviteFromStudyRoom" = {
        camelName = "uninviteFromStudyRoom";
        fullName = "tokuly.school.v1.StudyRoomService/UninviteFromStudyRoom";
        path = "/tokuly.school.v1.StudyRoomService/UninviteFromStudyRoom";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.school.v1.UninviteFromStudyRoomRequest";
        responseType = "tokuly.school.v1.UninviteFromStudyRoomResponse";
        deprecated = false;
      };
      "UpdateStudyRoom" = {
        camelName = "updateStudyRoom";
        fullName = "tokuly.school.v1.StudyRoomService/UpdateStudyRoom";
        path = "/tokuly.school.v1.StudyRoomService/UpdateStudyRoom";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.school.v1.UpdateStudyRoomRequest";
        responseType = "tokuly.school.v1.UpdateStudyRoomResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.school.v1.StudyService" = {
    domain = "school";
    version = "v1";
    methods = {
      "CheerStudy" = {
        camelName = "cheerStudy";
        fullName = "tokuly.school.v1.StudyService/CheerStudy";
        path = "/tokuly.school.v1.StudyService/CheerStudy";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.school.v1.CheerStudyRequest";
        responseType = "tokuly.school.v1.CheerStudyResponse";
        deprecated = false;
      };
      "DeleteStudySession" = {
        camelName = "deleteStudySession";
        fullName = "tokuly.school.v1.StudyService/DeleteStudySession";
        path = "/tokuly.school.v1.StudyService/DeleteStudySession";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.school.v1.DeleteStudySessionRequest";
        responseType = "tokuly.school.v1.DeleteStudySessionResponse";
        deprecated = false;
      };
      "GetCurrentStudySession" = {
        camelName = "getCurrentStudySession";
        fullName = "tokuly.school.v1.StudyService/GetCurrentStudySession";
        path = "/tokuly.school.v1.StudyService/GetCurrentStudySession";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.school.v1.GetCurrentStudySessionRequest";
        responseType = "tokuly.school.v1.GetCurrentStudySessionResponse";
        deprecated = false;
      };
      "GetStudyHeatmap" = {
        camelName = "getStudyHeatmap";
        fullName = "tokuly.school.v1.StudyService/GetStudyHeatmap";
        path = "/tokuly.school.v1.StudyService/GetStudyHeatmap";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.school.v1.GetStudyHeatmapRequest";
        responseType = "tokuly.school.v1.GetStudyHeatmapResponse";
        deprecated = false;
      };
      "GetStudyProgress" = {
        camelName = "getStudyProgress";
        fullName = "tokuly.school.v1.StudyService/GetStudyProgress";
        path = "/tokuly.school.v1.StudyService/GetStudyProgress";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.school.v1.GetStudyProgressRequest";
        responseType = "tokuly.school.v1.GetStudyProgressResponse";
        deprecated = false;
      };
      "GetStudyRanking" = {
        camelName = "getStudyRanking";
        fullName = "tokuly.school.v1.StudyService/GetStudyRanking";
        path = "/tokuly.school.v1.StudyService/GetStudyRanking";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.school.v1.GetStudyRankingRequest";
        responseType = "tokuly.school.v1.GetStudyRankingResponse";
        deprecated = false;
      };
      "GetStudySummary" = {
        camelName = "getStudySummary";
        fullName = "tokuly.school.v1.StudyService/GetStudySummary";
        path = "/tokuly.school.v1.StudyService/GetStudySummary";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.school.v1.GetStudySummaryRequest";
        responseType = "tokuly.school.v1.GetStudySummaryResponse";
        deprecated = false;
      };
      "HeartbeatStudySession" = {
        camelName = "heartbeatStudySession";
        fullName = "tokuly.school.v1.StudyService/HeartbeatStudySession";
        path = "/tokuly.school.v1.StudyService/HeartbeatStudySession";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.school.v1.HeartbeatStudySessionRequest";
        responseType = "tokuly.school.v1.HeartbeatStudySessionResponse";
        deprecated = false;
      };
      "ListStudyCheers" = {
        camelName = "listStudyCheers";
        fullName = "tokuly.school.v1.StudyService/ListStudyCheers";
        path = "/tokuly.school.v1.StudyService/ListStudyCheers";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.school.v1.ListStudyCheersRequest";
        responseType = "tokuly.school.v1.ListStudyCheersResponse";
        deprecated = false;
      };
      "ListStudySessions" = {
        camelName = "listStudySessions";
        fullName = "tokuly.school.v1.StudyService/ListStudySessions";
        path = "/tokuly.school.v1.StudyService/ListStudySessions";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.school.v1.ListStudySessionsRequest";
        responseType = "tokuly.school.v1.ListStudySessionsResponse";
        deprecated = false;
      };
      "ListStudyingFriends" = {
        camelName = "listStudyingFriends";
        fullName = "tokuly.school.v1.StudyService/ListStudyingFriends";
        path = "/tokuly.school.v1.StudyService/ListStudyingFriends";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.school.v1.ListStudyingFriendsRequest";
        responseType = "tokuly.school.v1.ListStudyingFriendsResponse";
        deprecated = false;
      };
      "LogStudySession" = {
        camelName = "logStudySession";
        fullName = "tokuly.school.v1.StudyService/LogStudySession";
        path = "/tokuly.school.v1.StudyService/LogStudySession";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.school.v1.LogStudySessionRequest";
        responseType = "tokuly.school.v1.LogStudySessionResponse";
        deprecated = false;
      };
      "PauseStudySession" = {
        camelName = "pauseStudySession";
        fullName = "tokuly.school.v1.StudyService/PauseStudySession";
        path = "/tokuly.school.v1.StudyService/PauseStudySession";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.school.v1.PauseStudySessionRequest";
        responseType = "tokuly.school.v1.PauseStudySessionResponse";
        deprecated = false;
      };
      "ResumeStudySession" = {
        camelName = "resumeStudySession";
        fullName = "tokuly.school.v1.StudyService/ResumeStudySession";
        path = "/tokuly.school.v1.StudyService/ResumeStudySession";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.school.v1.ResumeStudySessionRequest";
        responseType = "tokuly.school.v1.ResumeStudySessionResponse";
        deprecated = false;
      };
      "SkipStudyPhase" = {
        camelName = "skipStudyPhase";
        fullName = "tokuly.school.v1.StudyService/SkipStudyPhase";
        path = "/tokuly.school.v1.StudyService/SkipStudyPhase";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.school.v1.SkipStudyPhaseRequest";
        responseType = "tokuly.school.v1.SkipStudyPhaseResponse";
        deprecated = false;
      };
      "StartStudySession" = {
        camelName = "startStudySession";
        fullName = "tokuly.school.v1.StudyService/StartStudySession";
        path = "/tokuly.school.v1.StudyService/StartStudySession";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.school.v1.StartStudySessionRequest";
        responseType = "tokuly.school.v1.StartStudySessionResponse";
        deprecated = false;
      };
      "StopStudySession" = {
        camelName = "stopStudySession";
        fullName = "tokuly.school.v1.StudyService/StopStudySession";
        path = "/tokuly.school.v1.StudyService/StopStudySession";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.school.v1.StopStudySessionRequest";
        responseType = "tokuly.school.v1.StopStudySessionResponse";
        deprecated = false;
      };
      "UpdateStudySession" = {
        camelName = "updateStudySession";
        fullName = "tokuly.school.v1.StudyService/UpdateStudySession";
        path = "/tokuly.school.v1.StudyService/UpdateStudySession";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.school.v1.UpdateStudySessionRequest";
        responseType = "tokuly.school.v1.UpdateStudySessionResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.school.v1.TimetableService" = {
    domain = "school";
    version = "v1";
    methods = {
      "CopyFriendTimetable" = {
        camelName = "copyFriendTimetable";
        fullName = "tokuly.school.v1.TimetableService/CopyFriendTimetable";
        path = "/tokuly.school.v1.TimetableService/CopyFriendTimetable";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.school.v1.CopyFriendTimetableRequest";
        responseType = "tokuly.school.v1.CopyFriendTimetableResponse";
        deprecated = false;
      };
      "CreateDayOverride" = {
        camelName = "createDayOverride";
        fullName = "tokuly.school.v1.TimetableService/CreateDayOverride";
        path = "/tokuly.school.v1.TimetableService/CreateDayOverride";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.school.v1.CreateDayOverrideRequest";
        responseType = "tokuly.school.v1.CreateDayOverrideResponse";
        deprecated = false;
      };
      "CreateSubject" = {
        camelName = "createSubject";
        fullName = "tokuly.school.v1.TimetableService/CreateSubject";
        path = "/tokuly.school.v1.TimetableService/CreateSubject";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.school.v1.CreateSubjectRequest";
        responseType = "tokuly.school.v1.CreateSubjectResponse";
        deprecated = false;
      };
      "CreateTerm" = {
        camelName = "createTerm";
        fullName = "tokuly.school.v1.TimetableService/CreateTerm";
        path = "/tokuly.school.v1.TimetableService/CreateTerm";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.school.v1.CreateTermRequest";
        responseType = "tokuly.school.v1.CreateTermResponse";
        deprecated = false;
      };
      "CreateTimetableChange" = {
        camelName = "createTimetableChange";
        fullName = "tokuly.school.v1.TimetableService/CreateTimetableChange";
        path = "/tokuly.school.v1.TimetableService/CreateTimetableChange";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.school.v1.CreateTimetableChangeRequest";
        responseType = "tokuly.school.v1.CreateTimetableChangeResponse";
        deprecated = false;
      };
      "DeleteDayOverride" = {
        camelName = "deleteDayOverride";
        fullName = "tokuly.school.v1.TimetableService/DeleteDayOverride";
        path = "/tokuly.school.v1.TimetableService/DeleteDayOverride";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.school.v1.DeleteDayOverrideRequest";
        responseType = "tokuly.school.v1.DeleteDayOverrideResponse";
        deprecated = false;
      };
      "DeleteSubject" = {
        camelName = "deleteSubject";
        fullName = "tokuly.school.v1.TimetableService/DeleteSubject";
        path = "/tokuly.school.v1.TimetableService/DeleteSubject";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.school.v1.DeleteSubjectRequest";
        responseType = "tokuly.school.v1.DeleteSubjectResponse";
        deprecated = false;
      };
      "DeleteTerm" = {
        camelName = "deleteTerm";
        fullName = "tokuly.school.v1.TimetableService/DeleteTerm";
        path = "/tokuly.school.v1.TimetableService/DeleteTerm";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.school.v1.DeleteTermRequest";
        responseType = "tokuly.school.v1.DeleteTermResponse";
        deprecated = false;
      };
      "DeleteTimetableChange" = {
        camelName = "deleteTimetableChange";
        fullName = "tokuly.school.v1.TimetableService/DeleteTimetableChange";
        path = "/tokuly.school.v1.TimetableService/DeleteTimetableChange";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.school.v1.DeleteTimetableChangeRequest";
        responseType = "tokuly.school.v1.DeleteTimetableChangeResponse";
        deprecated = false;
      };
      "DeleteTimetableEntries" = {
        camelName = "deleteTimetableEntries";
        fullName = "tokuly.school.v1.TimetableService/DeleteTimetableEntries";
        path = "/tokuly.school.v1.TimetableService/DeleteTimetableEntries";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.school.v1.DeleteTimetableEntriesRequest";
        responseType = "tokuly.school.v1.DeleteTimetableEntriesResponse";
        deprecated = false;
      };
      "FindCommonFreePeriods" = {
        camelName = "findCommonFreePeriods";
        fullName = "tokuly.school.v1.TimetableService/FindCommonFreePeriods";
        path = "/tokuly.school.v1.TimetableService/FindCommonFreePeriods";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.school.v1.FindCommonFreePeriodsRequest";
        responseType = "tokuly.school.v1.FindCommonFreePeriodsResponse";
        deprecated = false;
      };
      "GetDay" = {
        camelName = "getDay";
        fullName = "tokuly.school.v1.TimetableService/GetDay";
        path = "/tokuly.school.v1.TimetableService/GetDay";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.school.v1.GetDayRequest";
        responseType = "tokuly.school.v1.GetDayResponse";
        deprecated = false;
      };
      "GetFriendTimetable" = {
        camelName = "getFriendTimetable";
        fullName = "tokuly.school.v1.TimetableService/GetFriendTimetable";
        path = "/tokuly.school.v1.TimetableService/GetFriendTimetable";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.school.v1.GetFriendTimetableRequest";
        responseType = "tokuly.school.v1.GetFriendTimetableResponse";
        deprecated = false;
      };
      "GetNow" = {
        camelName = "getNow";
        fullName = "tokuly.school.v1.TimetableService/GetNow";
        path = "/tokuly.school.v1.TimetableService/GetNow";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.school.v1.GetNowRequest";
        responseType = "tokuly.school.v1.GetNowResponse";
        deprecated = false;
      };
      "GetTerm" = {
        camelName = "getTerm";
        fullName = "tokuly.school.v1.TimetableService/GetTerm";
        path = "/tokuly.school.v1.TimetableService/GetTerm";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.school.v1.GetTermRequest";
        responseType = "tokuly.school.v1.GetTermResponse";
        deprecated = false;
      };
      "ListDays" = {
        camelName = "listDays";
        fullName = "tokuly.school.v1.TimetableService/ListDays";
        path = "/tokuly.school.v1.TimetableService/ListDays";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.school.v1.ListDaysRequest";
        responseType = "tokuly.school.v1.ListDaysResponse";
        deprecated = false;
      };
      "ListFriendTimetables" = {
        camelName = "listFriendTimetables";
        fullName = "tokuly.school.v1.TimetableService/ListFriendTimetables";
        path = "/tokuly.school.v1.TimetableService/ListFriendTimetables";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.school.v1.ListFriendTimetablesRequest";
        responseType = "tokuly.school.v1.ListFriendTimetablesResponse";
        deprecated = false;
      };
      "ListLayoutPresets" = {
        camelName = "listLayoutPresets";
        fullName = "tokuly.school.v1.TimetableService/ListLayoutPresets";
        path = "/tokuly.school.v1.TimetableService/ListLayoutPresets";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.school.v1.ListLayoutPresetsRequest";
        responseType = "tokuly.school.v1.ListLayoutPresetsResponse";
        deprecated = false;
      };
      "ListSubjects" = {
        camelName = "listSubjects";
        fullName = "tokuly.school.v1.TimetableService/ListSubjects";
        path = "/tokuly.school.v1.TimetableService/ListSubjects";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.school.v1.ListSubjectsRequest";
        responseType = "tokuly.school.v1.ListSubjectsResponse";
        deprecated = false;
      };
      "ListTerms" = {
        camelName = "listTerms";
        fullName = "tokuly.school.v1.TimetableService/ListTerms";
        path = "/tokuly.school.v1.TimetableService/ListTerms";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.school.v1.ListTermsRequest";
        responseType = "tokuly.school.v1.ListTermsResponse";
        deprecated = false;
      };
      "PutTimetableEntries" = {
        camelName = "putTimetableEntries";
        fullName = "tokuly.school.v1.TimetableService/PutTimetableEntries";
        path = "/tokuly.school.v1.TimetableService/PutTimetableEntries";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.school.v1.PutTimetableEntriesRequest";
        responseType = "tokuly.school.v1.PutTimetableEntriesResponse";
        deprecated = false;
      };
      "UpdateSubject" = {
        camelName = "updateSubject";
        fullName = "tokuly.school.v1.TimetableService/UpdateSubject";
        path = "/tokuly.school.v1.TimetableService/UpdateSubject";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.school.v1.UpdateSubjectRequest";
        responseType = "tokuly.school.v1.UpdateSubjectResponse";
        deprecated = false;
      };
      "UpdateTerm" = {
        camelName = "updateTerm";
        fullName = "tokuly.school.v1.TimetableService/UpdateTerm";
        path = "/tokuly.school.v1.TimetableService/UpdateTerm";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.school.v1.UpdateTermRequest";
        responseType = "tokuly.school.v1.UpdateTermResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.search.v1.SearchAdminService" = {
    domain = "search";
    version = "v1";
    methods = {
      "AddBlockedTerm" = {
        camelName = "addBlockedTerm";
        fullName = "tokuly.search.v1.SearchAdminService/AddBlockedTerm";
        path = "/tokuly.search.v1.SearchAdminService/AddBlockedTerm";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.search.v1.AddBlockedTermRequest";
        responseType = "tokuly.search.v1.AddBlockedTermResponse";
        deprecated = false;
      };
      "DeleteDocument" = {
        camelName = "deleteDocument";
        fullName = "tokuly.search.v1.SearchAdminService/DeleteDocument";
        path = "/tokuly.search.v1.SearchAdminService/DeleteDocument";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.search.v1.DeleteDocumentRequest";
        responseType = "tokuly.search.v1.DeleteDocumentResponse";
        deprecated = false;
      };
      "DeleteSynonymGroup" = {
        camelName = "deleteSynonymGroup";
        fullName = "tokuly.search.v1.SearchAdminService/DeleteSynonymGroup";
        path = "/tokuly.search.v1.SearchAdminService/DeleteSynonymGroup";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.search.v1.DeleteSynonymGroupRequest";
        responseType = "tokuly.search.v1.DeleteSynonymGroupResponse";
        deprecated = false;
      };
      "GetIndexStats" = {
        camelName = "getIndexStats";
        fullName = "tokuly.search.v1.SearchAdminService/GetIndexStats";
        path = "/tokuly.search.v1.SearchAdminService/GetIndexStats";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.search.v1.GetIndexStatsRequest";
        responseType = "tokuly.search.v1.GetIndexStatsResponse";
        deprecated = false;
      };
      "ListBlockedTerms" = {
        camelName = "listBlockedTerms";
        fullName = "tokuly.search.v1.SearchAdminService/ListBlockedTerms";
        path = "/tokuly.search.v1.SearchAdminService/ListBlockedTerms";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.search.v1.ListBlockedTermsRequest";
        responseType = "tokuly.search.v1.ListBlockedTermsResponse";
        deprecated = false;
      };
      "ListSynonymGroups" = {
        camelName = "listSynonymGroups";
        fullName = "tokuly.search.v1.SearchAdminService/ListSynonymGroups";
        path = "/tokuly.search.v1.SearchAdminService/ListSynonymGroups";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.search.v1.ListSynonymGroupsRequest";
        responseType = "tokuly.search.v1.ListSynonymGroupsResponse";
        deprecated = false;
      };
      "Reindex" = {
        camelName = "reindex";
        fullName = "tokuly.search.v1.SearchAdminService/Reindex";
        path = "/tokuly.search.v1.SearchAdminService/Reindex";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.search.v1.ReindexRequest";
        responseType = "tokuly.search.v1.ReindexResponse";
        deprecated = false;
      };
      "RemoveBlockedTerm" = {
        camelName = "removeBlockedTerm";
        fullName = "tokuly.search.v1.SearchAdminService/RemoveBlockedTerm";
        path = "/tokuly.search.v1.SearchAdminService/RemoveBlockedTerm";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.search.v1.RemoveBlockedTermRequest";
        responseType = "tokuly.search.v1.RemoveBlockedTermResponse";
        deprecated = false;
      };
      "SaveSynonymGroup" = {
        camelName = "saveSynonymGroup";
        fullName = "tokuly.search.v1.SearchAdminService/SaveSynonymGroup";
        path = "/tokuly.search.v1.SearchAdminService/SaveSynonymGroup";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.search.v1.SaveSynonymGroupRequest";
        responseType = "tokuly.search.v1.SaveSynonymGroupResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.search.v1.SearchService" = {
    domain = "search";
    version = "v1";
    methods = {
      "ClearRecentSearches" = {
        camelName = "clearRecentSearches";
        fullName = "tokuly.search.v1.SearchService/ClearRecentSearches";
        path = "/tokuly.search.v1.SearchService/ClearRecentSearches";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.search.v1.ClearRecentSearchesRequest";
        responseType = "tokuly.search.v1.ClearRecentSearchesResponse";
        deprecated = false;
      };
      "DeleteRecentSearch" = {
        camelName = "deleteRecentSearch";
        fullName = "tokuly.search.v1.SearchService/DeleteRecentSearch";
        path = "/tokuly.search.v1.SearchService/DeleteRecentSearch";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.search.v1.DeleteRecentSearchRequest";
        responseType = "tokuly.search.v1.DeleteRecentSearchResponse";
        deprecated = false;
      };
      "GetTrending" = {
        camelName = "getTrending";
        fullName = "tokuly.search.v1.SearchService/GetTrending";
        path = "/tokuly.search.v1.SearchService/GetTrending";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.search.v1.GetTrendingRequest";
        responseType = "tokuly.search.v1.GetTrendingResponse";
        deprecated = false;
      };
      "ListRecentSearches" = {
        camelName = "listRecentSearches";
        fullName = "tokuly.search.v1.SearchService/ListRecentSearches";
        path = "/tokuly.search.v1.SearchService/ListRecentSearches";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.search.v1.ListRecentSearchesRequest";
        responseType = "tokuly.search.v1.ListRecentSearchesResponse";
        deprecated = false;
      };
      "Search" = {
        camelName = "search";
        fullName = "tokuly.search.v1.SearchService/Search";
        path = "/tokuly.search.v1.SearchService/Search";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.search.v1.SearchRequest";
        responseType = "tokuly.search.v1.SearchResponse";
        deprecated = false;
      };
      "SetHistoryPaused" = {
        camelName = "setHistoryPaused";
        fullName = "tokuly.search.v1.SearchService/SetHistoryPaused";
        path = "/tokuly.search.v1.SearchService/SetHistoryPaused";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.search.v1.SetHistoryPausedRequest";
        responseType = "tokuly.search.v1.SetHistoryPausedResponse";
        deprecated = false;
      };
      "Suggest" = {
        camelName = "suggest";
        fullName = "tokuly.search.v1.SearchService/Suggest";
        path = "/tokuly.search.v1.SearchService/Suggest";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.search.v1.SuggestRequest";
        responseType = "tokuly.search.v1.SuggestResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.shorts.v1.ShortAnalyticsService" = {
    domain = "shorts";
    version = "v1";
    methods = {
      "GetChannelShortsAnalytics" = {
        camelName = "getChannelShortsAnalytics";
        fullName = "tokuly.shorts.v1.ShortAnalyticsService/GetChannelShortsAnalytics";
        path = "/tokuly.shorts.v1.ShortAnalyticsService/GetChannelShortsAnalytics";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.shorts.v1.GetChannelShortsAnalyticsRequest";
        responseType = "tokuly.shorts.v1.GetChannelShortsAnalyticsResponse";
        deprecated = false;
      };
      "GetShortAnalytics" = {
        camelName = "getShortAnalytics";
        fullName = "tokuly.shorts.v1.ShortAnalyticsService/GetShortAnalytics";
        path = "/tokuly.shorts.v1.ShortAnalyticsService/GetShortAnalytics";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.shorts.v1.GetShortAnalyticsRequest";
        responseType = "tokuly.shorts.v1.GetShortAnalyticsResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.shorts.v1.ShortDiscoveryService" = {
    domain = "shorts";
    version = "v1";
    methods = {
      "GetHashtag" = {
        camelName = "getHashtag";
        fullName = "tokuly.shorts.v1.ShortDiscoveryService/GetHashtag";
        path = "/tokuly.shorts.v1.ShortDiscoveryService/GetHashtag";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.shorts.v1.GetHashtagRequest";
        responseType = "tokuly.shorts.v1.GetHashtagResponse";
        deprecated = false;
      };
      "GetSound" = {
        camelName = "getSound";
        fullName = "tokuly.shorts.v1.ShortDiscoveryService/GetSound";
        path = "/tokuly.shorts.v1.ShortDiscoveryService/GetSound";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.shorts.v1.GetSoundRequest";
        responseType = "tokuly.shorts.v1.GetSoundResponse";
        deprecated = false;
      };
      "ListChannelShorts" = {
        camelName = "listChannelShorts";
        fullName = "tokuly.shorts.v1.ShortDiscoveryService/ListChannelShorts";
        path = "/tokuly.shorts.v1.ShortDiscoveryService/ListChannelShorts";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.shorts.v1.ListChannelShortsRequest";
        responseType = "tokuly.shorts.v1.ListChannelShortsResponse";
        deprecated = false;
      };
      "ListHashtagShorts" = {
        camelName = "listHashtagShorts";
        fullName = "tokuly.shorts.v1.ShortDiscoveryService/ListHashtagShorts";
        path = "/tokuly.shorts.v1.ShortDiscoveryService/ListHashtagShorts";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.shorts.v1.ListHashtagShortsRequest";
        responseType = "tokuly.shorts.v1.ListHashtagShortsResponse";
        deprecated = false;
      };
      "ListSoundShorts" = {
        camelName = "listSoundShorts";
        fullName = "tokuly.shorts.v1.ShortDiscoveryService/ListSoundShorts";
        path = "/tokuly.shorts.v1.ShortDiscoveryService/ListSoundShorts";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.shorts.v1.ListSoundShortsRequest";
        responseType = "tokuly.shorts.v1.ListSoundShortsResponse";
        deprecated = false;
      };
      "ListTrendingHashtags" = {
        camelName = "listTrendingHashtags";
        fullName = "tokuly.shorts.v1.ShortDiscoveryService/ListTrendingHashtags";
        path = "/tokuly.shorts.v1.ShortDiscoveryService/ListTrendingHashtags";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.shorts.v1.ListTrendingHashtagsRequest";
        responseType = "tokuly.shorts.v1.ListTrendingHashtagsResponse";
        deprecated = false;
      };
      "ListUserShorts" = {
        camelName = "listUserShorts";
        fullName = "tokuly.shorts.v1.ShortDiscoveryService/ListUserShorts";
        path = "/tokuly.shorts.v1.ShortDiscoveryService/ListUserShorts";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.shorts.v1.ListUserShortsRequest";
        responseType = "tokuly.shorts.v1.ListUserShortsResponse";
        deprecated = false;
      };
      "SuggestHashtags" = {
        camelName = "suggestHashtags";
        fullName = "tokuly.shorts.v1.ShortDiscoveryService/SuggestHashtags";
        path = "/tokuly.shorts.v1.ShortDiscoveryService/SuggestHashtags";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.shorts.v1.SuggestHashtagsRequest";
        responseType = "tokuly.shorts.v1.SuggestHashtagsResponse";
        deprecated = false;
      };
      "SuggestSounds" = {
        camelName = "suggestSounds";
        fullName = "tokuly.shorts.v1.ShortDiscoveryService/SuggestSounds";
        path = "/tokuly.shorts.v1.ShortDiscoveryService/SuggestSounds";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.shorts.v1.SuggestSoundsRequest";
        responseType = "tokuly.shorts.v1.SuggestSoundsResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.shorts.v1.ShortFeedService" = {
    domain = "shorts";
    version = "v1";
    methods = {
      "GetFollowingFeed" = {
        camelName = "getFollowingFeed";
        fullName = "tokuly.shorts.v1.ShortFeedService/GetFollowingFeed";
        path = "/tokuly.shorts.v1.ShortFeedService/GetFollowingFeed";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.shorts.v1.GetFollowingFeedRequest";
        responseType = "tokuly.shorts.v1.GetFollowingFeedResponse";
        deprecated = false;
      };
      "GetForYouFeed" = {
        camelName = "getForYouFeed";
        fullName = "tokuly.shorts.v1.ShortFeedService/GetForYouFeed";
        path = "/tokuly.shorts.v1.ShortFeedService/GetForYouFeed";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.shorts.v1.GetForYouFeedRequest";
        responseType = "tokuly.shorts.v1.GetForYouFeedResponse";
        deprecated = false;
      };
      "GetFriendsFeed" = {
        camelName = "getFriendsFeed";
        fullName = "tokuly.shorts.v1.ShortFeedService/GetFriendsFeed";
        path = "/tokuly.shorts.v1.ShortFeedService/GetFriendsFeed";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.shorts.v1.GetFriendsFeedRequest";
        responseType = "tokuly.shorts.v1.GetFriendsFeedResponse";
        deprecated = false;
      };
      "MarkNotInterested" = {
        camelName = "markNotInterested";
        fullName = "tokuly.shorts.v1.ShortFeedService/MarkNotInterested";
        path = "/tokuly.shorts.v1.ShortFeedService/MarkNotInterested";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.shorts.v1.MarkNotInterestedRequest";
        responseType = "tokuly.shorts.v1.MarkNotInterestedResponse";
        deprecated = false;
      };
      "ReportPlayback" = {
        camelName = "reportPlayback";
        fullName = "tokuly.shorts.v1.ShortFeedService/ReportPlayback";
        path = "/tokuly.shorts.v1.ShortFeedService/ReportPlayback";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.shorts.v1.ReportPlaybackRequest";
        responseType = "tokuly.shorts.v1.ReportPlaybackResponse";
        deprecated = false;
      };
      "UndoNotInterested" = {
        camelName = "undoNotInterested";
        fullName = "tokuly.shorts.v1.ShortFeedService/UndoNotInterested";
        path = "/tokuly.shorts.v1.ShortFeedService/UndoNotInterested";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.shorts.v1.UndoNotInterestedRequest";
        responseType = "tokuly.shorts.v1.UndoNotInterestedResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.shorts.v1.ShortService" = {
    domain = "shorts";
    version = "v1";
    methods = {
      "BatchGetShorts" = {
        camelName = "batchGetShorts";
        fullName = "tokuly.shorts.v1.ShortService/BatchGetShorts";
        path = "/tokuly.shorts.v1.ShortService/BatchGetShorts";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.shorts.v1.BatchGetShortsRequest";
        responseType = "tokuly.shorts.v1.BatchGetShortsResponse";
        deprecated = false;
      };
      "CreateShort" = {
        camelName = "createShort";
        fullName = "tokuly.shorts.v1.ShortService/CreateShort";
        path = "/tokuly.shorts.v1.ShortService/CreateShort";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.shorts.v1.CreateShortRequest";
        responseType = "tokuly.shorts.v1.CreateShortResponse";
        deprecated = false;
      };
      "DeleteShort" = {
        camelName = "deleteShort";
        fullName = "tokuly.shorts.v1.ShortService/DeleteShort";
        path = "/tokuly.shorts.v1.ShortService/DeleteShort";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.shorts.v1.DeleteShortRequest";
        responseType = "tokuly.shorts.v1.DeleteShortResponse";
        deprecated = false;
      };
      "GetShort" = {
        camelName = "getShort";
        fullName = "tokuly.shorts.v1.ShortService/GetShort";
        path = "/tokuly.shorts.v1.ShortService/GetShort";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.shorts.v1.GetShortRequest";
        responseType = "tokuly.shorts.v1.GetShortResponse";
        deprecated = false;
      };
      "ListLikedShorts" = {
        camelName = "listLikedShorts";
        fullName = "tokuly.shorts.v1.ShortService/ListLikedShorts";
        path = "/tokuly.shorts.v1.ShortService/ListLikedShorts";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.shorts.v1.ListLikedShortsRequest";
        responseType = "tokuly.shorts.v1.ListLikedShortsResponse";
        deprecated = false;
      };
      "ListMyShorts" = {
        camelName = "listMyShorts";
        fullName = "tokuly.shorts.v1.ShortService/ListMyShorts";
        path = "/tokuly.shorts.v1.ShortService/ListMyShorts";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.shorts.v1.ListMyShortsRequest";
        responseType = "tokuly.shorts.v1.ListMyShortsResponse";
        deprecated = false;
      };
      "ListRemixes" = {
        camelName = "listRemixes";
        fullName = "tokuly.shorts.v1.ShortService/ListRemixes";
        path = "/tokuly.shorts.v1.ShortService/ListRemixes";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.shorts.v1.ListRemixesRequest";
        responseType = "tokuly.shorts.v1.ListRemixesResponse";
        deprecated = false;
      };
      "ListSavedShorts" = {
        camelName = "listSavedShorts";
        fullName = "tokuly.shorts.v1.ShortService/ListSavedShorts";
        path = "/tokuly.shorts.v1.ShortService/ListSavedShorts";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.shorts.v1.ListSavedShortsRequest";
        responseType = "tokuly.shorts.v1.ListSavedShortsResponse";
        deprecated = false;
      };
      "PinShort" = {
        camelName = "pinShort";
        fullName = "tokuly.shorts.v1.ShortService/PinShort";
        path = "/tokuly.shorts.v1.ShortService/PinShort";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.shorts.v1.PinShortRequest";
        responseType = "tokuly.shorts.v1.PinShortResponse";
        deprecated = false;
      };
      "SaveShort" = {
        camelName = "saveShort";
        fullName = "tokuly.shorts.v1.ShortService/SaveShort";
        path = "/tokuly.shorts.v1.ShortService/SaveShort";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.shorts.v1.SaveShortRequest";
        responseType = "tokuly.shorts.v1.SaveShortResponse";
        deprecated = false;
      };
      "ShareShort" = {
        camelName = "shareShort";
        fullName = "tokuly.shorts.v1.ShortService/ShareShort";
        path = "/tokuly.shorts.v1.ShortService/ShareShort";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.shorts.v1.ShareShortRequest";
        responseType = "tokuly.shorts.v1.ShareShortResponse";
        deprecated = false;
      };
      "UnpinShort" = {
        camelName = "unpinShort";
        fullName = "tokuly.shorts.v1.ShortService/UnpinShort";
        path = "/tokuly.shorts.v1.ShortService/UnpinShort";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.shorts.v1.UnpinShortRequest";
        responseType = "tokuly.shorts.v1.UnpinShortResponse";
        deprecated = false;
      };
      "UnsaveShort" = {
        camelName = "unsaveShort";
        fullName = "tokuly.shorts.v1.ShortService/UnsaveShort";
        path = "/tokuly.shorts.v1.ShortService/UnsaveShort";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.shorts.v1.UnsaveShortRequest";
        responseType = "tokuly.shorts.v1.UnsaveShortResponse";
        deprecated = false;
      };
      "UpdateShort" = {
        camelName = "updateShort";
        fullName = "tokuly.shorts.v1.ShortService/UpdateShort";
        path = "/tokuly.shorts.v1.ShortService/UpdateShort";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.shorts.v1.UpdateShortRequest";
        responseType = "tokuly.shorts.v1.UpdateShortResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.social.v1.CircleService" = {
    domain = "social";
    version = "v1";
    methods = {
      "AddCircleMembers" = {
        camelName = "addCircleMembers";
        fullName = "tokuly.social.v1.CircleService/AddCircleMembers";
        path = "/tokuly.social.v1.CircleService/AddCircleMembers";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.social.v1.AddCircleMembersRequest";
        responseType = "tokuly.social.v1.AddCircleMembersResponse";
        deprecated = false;
      };
      "CreateCircle" = {
        camelName = "createCircle";
        fullName = "tokuly.social.v1.CircleService/CreateCircle";
        path = "/tokuly.social.v1.CircleService/CreateCircle";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.social.v1.CreateCircleRequest";
        responseType = "tokuly.social.v1.CreateCircleResponse";
        deprecated = false;
      };
      "DeleteCircle" = {
        camelName = "deleteCircle";
        fullName = "tokuly.social.v1.CircleService/DeleteCircle";
        path = "/tokuly.social.v1.CircleService/DeleteCircle";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.social.v1.DeleteCircleRequest";
        responseType = "tokuly.social.v1.DeleteCircleResponse";
        deprecated = false;
      };
      "GetCircle" = {
        camelName = "getCircle";
        fullName = "tokuly.social.v1.CircleService/GetCircle";
        path = "/tokuly.social.v1.CircleService/GetCircle";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.social.v1.GetCircleRequest";
        responseType = "tokuly.social.v1.GetCircleResponse";
        deprecated = false;
      };
      "ListCircleCandidates" = {
        camelName = "listCircleCandidates";
        fullName = "tokuly.social.v1.CircleService/ListCircleCandidates";
        path = "/tokuly.social.v1.CircleService/ListCircleCandidates";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.social.v1.ListCircleCandidatesRequest";
        responseType = "tokuly.social.v1.ListCircleCandidatesResponse";
        deprecated = false;
      };
      "ListCircleMembers" = {
        camelName = "listCircleMembers";
        fullName = "tokuly.social.v1.CircleService/ListCircleMembers";
        path = "/tokuly.social.v1.CircleService/ListCircleMembers";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.social.v1.ListCircleMembersRequest";
        responseType = "tokuly.social.v1.ListCircleMembersResponse";
        deprecated = false;
      };
      "ListCircles" = {
        camelName = "listCircles";
        fullName = "tokuly.social.v1.CircleService/ListCircles";
        path = "/tokuly.social.v1.CircleService/ListCircles";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.social.v1.ListCirclesRequest";
        responseType = "tokuly.social.v1.ListCirclesResponse";
        deprecated = false;
      };
      "RemoveCircleMembers" = {
        camelName = "removeCircleMembers";
        fullName = "tokuly.social.v1.CircleService/RemoveCircleMembers";
        path = "/tokuly.social.v1.CircleService/RemoveCircleMembers";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.social.v1.RemoveCircleMembersRequest";
        responseType = "tokuly.social.v1.RemoveCircleMembersResponse";
        deprecated = false;
      };
      "ReorderCircles" = {
        camelName = "reorderCircles";
        fullName = "tokuly.social.v1.CircleService/ReorderCircles";
        path = "/tokuly.social.v1.CircleService/ReorderCircles";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.social.v1.ReorderCirclesRequest";
        responseType = "tokuly.social.v1.ReorderCirclesResponse";
        deprecated = false;
      };
      "UpdateCircle" = {
        camelName = "updateCircle";
        fullName = "tokuly.social.v1.CircleService/UpdateCircle";
        path = "/tokuly.social.v1.CircleService/UpdateCircle";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.social.v1.UpdateCircleRequest";
        responseType = "tokuly.social.v1.UpdateCircleResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.social.v1.FollowService" = {
    domain = "social";
    version = "v1";
    methods = {
      "CancelFollowRequest" = {
        camelName = "cancelFollowRequest";
        fullName = "tokuly.social.v1.FollowService/CancelFollowRequest";
        path = "/tokuly.social.v1.FollowService/CancelFollowRequest";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.social.v1.CancelFollowRequestRequest";
        responseType = "tokuly.social.v1.CancelFollowRequestResponse";
        deprecated = false;
      };
      "DismissFollowSuggestion" = {
        camelName = "dismissFollowSuggestion";
        fullName = "tokuly.social.v1.FollowService/DismissFollowSuggestion";
        path = "/tokuly.social.v1.FollowService/DismissFollowSuggestion";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.social.v1.DismissFollowSuggestionRequest";
        responseType = "tokuly.social.v1.DismissFollowSuggestionResponse";
        deprecated = false;
      };
      "Follow" = {
        camelName = "follow";
        fullName = "tokuly.social.v1.FollowService/Follow";
        path = "/tokuly.social.v1.FollowService/Follow";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.social.v1.FollowRequest";
        responseType = "tokuly.social.v1.FollowResponse";
        deprecated = false;
      };
      "GetFollowSettings" = {
        camelName = "getFollowSettings";
        fullName = "tokuly.social.v1.FollowService/GetFollowSettings";
        path = "/tokuly.social.v1.FollowService/GetFollowSettings";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.social.v1.GetFollowSettingsRequest";
        responseType = "tokuly.social.v1.GetFollowSettingsResponse";
        deprecated = false;
      };
      "GetFollowSummary" = {
        camelName = "getFollowSummary";
        fullName = "tokuly.social.v1.FollowService/GetFollowSummary";
        path = "/tokuly.social.v1.FollowService/GetFollowSummary";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.social.v1.GetFollowSummaryRequest";
        responseType = "tokuly.social.v1.GetFollowSummaryResponse";
        deprecated = false;
      };
      "ListFollowRequests" = {
        camelName = "listFollowRequests";
        fullName = "tokuly.social.v1.FollowService/ListFollowRequests";
        path = "/tokuly.social.v1.FollowService/ListFollowRequests";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.social.v1.ListFollowRequestsRequest";
        responseType = "tokuly.social.v1.ListFollowRequestsResponse";
        deprecated = false;
      };
      "ListFollowSuggestions" = {
        camelName = "listFollowSuggestions";
        fullName = "tokuly.social.v1.FollowService/ListFollowSuggestions";
        path = "/tokuly.social.v1.FollowService/ListFollowSuggestions";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.social.v1.ListFollowSuggestionsRequest";
        responseType = "tokuly.social.v1.ListFollowSuggestionsResponse";
        deprecated = false;
      };
      "ListFollows" = {
        camelName = "listFollows";
        fullName = "tokuly.social.v1.FollowService/ListFollows";
        path = "/tokuly.social.v1.FollowService/ListFollows";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.social.v1.ListFollowsRequest";
        responseType = "tokuly.social.v1.ListFollowsResponse";
        deprecated = false;
      };
      "RemoveFollower" = {
        camelName = "removeFollower";
        fullName = "tokuly.social.v1.FollowService/RemoveFollower";
        path = "/tokuly.social.v1.FollowService/RemoveFollower";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.social.v1.RemoveFollowerRequest";
        responseType = "tokuly.social.v1.RemoveFollowerResponse";
        deprecated = false;
      };
      "RespondFollowRequest" = {
        camelName = "respondFollowRequest";
        fullName = "tokuly.social.v1.FollowService/RespondFollowRequest";
        path = "/tokuly.social.v1.FollowService/RespondFollowRequest";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.social.v1.RespondFollowRequestRequest";
        responseType = "tokuly.social.v1.RespondFollowRequestResponse";
        deprecated = false;
      };
      "Unfollow" = {
        camelName = "unfollow";
        fullName = "tokuly.social.v1.FollowService/Unfollow";
        path = "/tokuly.social.v1.FollowService/Unfollow";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.social.v1.UnfollowRequest";
        responseType = "tokuly.social.v1.UnfollowResponse";
        deprecated = false;
      };
      "UpdateFollowPrefs" = {
        camelName = "updateFollowPrefs";
        fullName = "tokuly.social.v1.FollowService/UpdateFollowPrefs";
        path = "/tokuly.social.v1.FollowService/UpdateFollowPrefs";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.social.v1.UpdateFollowPrefsRequest";
        responseType = "tokuly.social.v1.UpdateFollowPrefsResponse";
        deprecated = false;
      };
      "UpdateFollowSettings" = {
        camelName = "updateFollowSettings";
        fullName = "tokuly.social.v1.FollowService/UpdateFollowSettings";
        path = "/tokuly.social.v1.FollowService/UpdateFollowSettings";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.social.v1.UpdateFollowSettingsRequest";
        responseType = "tokuly.social.v1.UpdateFollowSettingsResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.social.v1.FriendService" = {
    domain = "social";
    version = "v1";
    methods = {
      "BlockUser" = {
        camelName = "blockUser";
        fullName = "tokuly.social.v1.FriendService/BlockUser";
        path = "/tokuly.social.v1.FriendService/BlockUser";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.social.v1.BlockUserRequest";
        responseType = "tokuly.social.v1.BlockUserResponse";
        deprecated = false;
      };
      "CancelFriendRequest" = {
        camelName = "cancelFriendRequest";
        fullName = "tokuly.social.v1.FriendService/CancelFriendRequest";
        path = "/tokuly.social.v1.FriendService/CancelFriendRequest";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.social.v1.CancelFriendRequestRequest";
        responseType = "tokuly.social.v1.CancelFriendRequestResponse";
        deprecated = false;
      };
      "DiscoverNearby" = {
        camelName = "discoverNearby";
        fullName = "tokuly.social.v1.FriendService/DiscoverNearby";
        path = "/tokuly.social.v1.FriendService/DiscoverNearby";
        kind = "server_streaming";
        clientStreaming = false;
        serverStreaming = true;
        requestType = "tokuly.social.v1.DiscoverNearbyRequest";
        responseType = "tokuly.social.v1.DiscoverNearbyResponse";
        deprecated = false;
      };
      "DismissSuggestion" = {
        camelName = "dismissSuggestion";
        fullName = "tokuly.social.v1.FriendService/DismissSuggestion";
        path = "/tokuly.social.v1.FriendService/DismissSuggestion";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.social.v1.DismissSuggestionRequest";
        responseType = "tokuly.social.v1.DismissSuggestionResponse";
        deprecated = false;
      };
      "GetFriendship" = {
        camelName = "getFriendship";
        fullName = "tokuly.social.v1.FriendService/GetFriendship";
        path = "/tokuly.social.v1.FriendService/GetFriendship";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.social.v1.GetFriendshipRequest";
        responseType = "tokuly.social.v1.GetFriendshipResponse";
        deprecated = false;
      };
      "GetMyInvite" = {
        camelName = "getMyInvite";
        fullName = "tokuly.social.v1.FriendService/GetMyInvite";
        path = "/tokuly.social.v1.FriendService/GetMyInvite";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.social.v1.GetMyInviteRequest";
        responseType = "tokuly.social.v1.GetMyInviteResponse";
        deprecated = false;
      };
      "ListBestFriends" = {
        camelName = "listBestFriends";
        fullName = "tokuly.social.v1.FriendService/ListBestFriends";
        path = "/tokuly.social.v1.FriendService/ListBestFriends";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.social.v1.ListBestFriendsRequest";
        responseType = "tokuly.social.v1.ListBestFriendsResponse";
        deprecated = false;
      };
      "ListBlockedUsers" = {
        camelName = "listBlockedUsers";
        fullName = "tokuly.social.v1.FriendService/ListBlockedUsers";
        path = "/tokuly.social.v1.FriendService/ListBlockedUsers";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.social.v1.ListBlockedUsersRequest";
        responseType = "tokuly.social.v1.ListBlockedUsersResponse";
        deprecated = false;
      };
      "ListFriendRequests" = {
        camelName = "listFriendRequests";
        fullName = "tokuly.social.v1.FriendService/ListFriendRequests";
        path = "/tokuly.social.v1.FriendService/ListFriendRequests";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.social.v1.ListFriendRequestsRequest";
        responseType = "tokuly.social.v1.ListFriendRequestsResponse";
        deprecated = false;
      };
      "ListFriends" = {
        camelName = "listFriends";
        fullName = "tokuly.social.v1.FriendService/ListFriends";
        path = "/tokuly.social.v1.FriendService/ListFriends";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.social.v1.ListFriendsRequest";
        responseType = "tokuly.social.v1.ListFriendsResponse";
        deprecated = false;
      };
      "ListIntros" = {
        camelName = "listIntros";
        fullName = "tokuly.social.v1.FriendService/ListIntros";
        path = "/tokuly.social.v1.FriendService/ListIntros";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.social.v1.ListIntrosRequest";
        responseType = "tokuly.social.v1.ListIntrosResponse";
        deprecated = false;
      };
      "ListSuggestions" = {
        camelName = "listSuggestions";
        fullName = "tokuly.social.v1.FriendService/ListSuggestions";
        path = "/tokuly.social.v1.FriendService/ListSuggestions";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.social.v1.ListSuggestionsRequest";
        responseType = "tokuly.social.v1.ListSuggestionsResponse";
        deprecated = false;
      };
      "MatchContacts" = {
        camelName = "matchContacts";
        fullName = "tokuly.social.v1.FriendService/MatchContacts";
        path = "/tokuly.social.v1.FriendService/MatchContacts";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.social.v1.MatchContactsRequest";
        responseType = "tokuly.social.v1.MatchContactsResponse";
        deprecated = false;
      };
      "RemoveFriend" = {
        camelName = "removeFriend";
        fullName = "tokuly.social.v1.FriendService/RemoveFriend";
        path = "/tokuly.social.v1.FriendService/RemoveFriend";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.social.v1.RemoveFriendRequest";
        responseType = "tokuly.social.v1.RemoveFriendResponse";
        deprecated = false;
      };
      "ResetMyInvite" = {
        camelName = "resetMyInvite";
        fullName = "tokuly.social.v1.FriendService/ResetMyInvite";
        path = "/tokuly.social.v1.FriendService/ResetMyInvite";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.social.v1.ResetMyInviteRequest";
        responseType = "tokuly.social.v1.ResetMyInviteResponse";
        deprecated = false;
      };
      "ResolveInvite" = {
        camelName = "resolveInvite";
        fullName = "tokuly.social.v1.FriendService/ResolveInvite";
        path = "/tokuly.social.v1.FriendService/ResolveInvite";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.social.v1.ResolveInviteRequest";
        responseType = "tokuly.social.v1.ResolveInviteResponse";
        deprecated = false;
      };
      "RespondFriendRequest" = {
        camelName = "respondFriendRequest";
        fullName = "tokuly.social.v1.FriendService/RespondFriendRequest";
        path = "/tokuly.social.v1.FriendService/RespondFriendRequest";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.social.v1.RespondFriendRequestRequest";
        responseType = "tokuly.social.v1.RespondFriendRequestResponse";
        deprecated = false;
      };
      "SendFriendRequest" = {
        camelName = "sendFriendRequest";
        fullName = "tokuly.social.v1.FriendService/SendFriendRequest";
        path = "/tokuly.social.v1.FriendService/SendFriendRequest";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.social.v1.SendFriendRequestRequest";
        responseType = "tokuly.social.v1.SendFriendRequestResponse";
        deprecated = false;
      };
      "UnblockUser" = {
        camelName = "unblockUser";
        fullName = "tokuly.social.v1.FriendService/UnblockUser";
        path = "/tokuly.social.v1.FriendService/UnblockUser";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.social.v1.UnblockUserRequest";
        responseType = "tokuly.social.v1.UnblockUserResponse";
        deprecated = false;
      };
      "UpdateFriendPrefs" = {
        camelName = "updateFriendPrefs";
        fullName = "tokuly.social.v1.FriendService/UpdateFriendPrefs";
        path = "/tokuly.social.v1.FriendService/UpdateFriendPrefs";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.social.v1.UpdateFriendPrefsRequest";
        responseType = "tokuly.social.v1.UpdateFriendPrefsResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.social.v1.InteractionService" = {
    domain = "social";
    version = "v1";
    methods = {
      "AckMapReactions" = {
        camelName = "ackMapReactions";
        fullName = "tokuly.social.v1.InteractionService/AckMapReactions";
        path = "/tokuly.social.v1.InteractionService/AckMapReactions";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.social.v1.AckMapReactionsRequest";
        responseType = "tokuly.social.v1.AckMapReactionsResponse";
        deprecated = false;
      };
      "Bump" = {
        camelName = "bump";
        fullName = "tokuly.social.v1.InteractionService/Bump";
        path = "/tokuly.social.v1.InteractionService/Bump";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.social.v1.BumpRequest";
        responseType = "tokuly.social.v1.BumpResponse";
        deprecated = false;
      };
      "Buzz" = {
        camelName = "buzz";
        fullName = "tokuly.social.v1.InteractionService/Buzz";
        path = "/tokuly.social.v1.InteractionService/Buzz";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.social.v1.BuzzRequest";
        responseType = "tokuly.social.v1.BuzzResponse";
        deprecated = false;
      };
      "GetMapViews" = {
        camelName = "getMapViews";
        fullName = "tokuly.social.v1.InteractionService/GetMapViews";
        path = "/tokuly.social.v1.InteractionService/GetMapViews";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.social.v1.GetMapViewsRequest";
        responseType = "tokuly.social.v1.GetMapViewsResponse";
        deprecated = false;
      };
      "Knock" = {
        camelName = "knock";
        fullName = "tokuly.social.v1.InteractionService/Knock";
        path = "/tokuly.social.v1.InteractionService/Knock";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.social.v1.KnockRequest";
        responseType = "tokuly.social.v1.KnockResponse";
        deprecated = false;
      };
      "ListBumps" = {
        camelName = "listBumps";
        fullName = "tokuly.social.v1.InteractionService/ListBumps";
        path = "/tokuly.social.v1.InteractionService/ListBumps";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.social.v1.ListBumpsRequest";
        responseType = "tokuly.social.v1.ListBumpsResponse";
        deprecated = false;
      };
      "ListPendingMapReactions" = {
        camelName = "listPendingMapReactions";
        fullName = "tokuly.social.v1.InteractionService/ListPendingMapReactions";
        path = "/tokuly.social.v1.InteractionService/ListPendingMapReactions";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.social.v1.ListPendingMapReactionsRequest";
        responseType = "tokuly.social.v1.ListPendingMapReactionsResponse";
        deprecated = false;
      };
      "RecordMapView" = {
        camelName = "recordMapView";
        fullName = "tokuly.social.v1.InteractionService/RecordMapView";
        path = "/tokuly.social.v1.InteractionService/RecordMapView";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.social.v1.RecordMapViewRequest";
        responseType = "tokuly.social.v1.RecordMapViewResponse";
        deprecated = false;
      };
      "SendMapReaction" = {
        camelName = "sendMapReaction";
        fullName = "tokuly.social.v1.InteractionService/SendMapReaction";
        path = "/tokuly.social.v1.InteractionService/SendMapReaction";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.social.v1.SendMapReactionRequest";
        responseType = "tokuly.social.v1.SendMapReactionResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.spaces.v1.HangoutService" = {
    domain = "spaces";
    version = "v1";
    methods = {
      "CreateHangout" = {
        camelName = "createHangout";
        fullName = "tokuly.spaces.v1.HangoutService/CreateHangout";
        path = "/tokuly.spaces.v1.HangoutService/CreateHangout";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.spaces.v1.CreateHangoutRequest";
        responseType = "tokuly.spaces.v1.CreateHangoutResponse";
        deprecated = false;
      };
      "DeleteHangout" = {
        camelName = "deleteHangout";
        fullName = "tokuly.spaces.v1.HangoutService/DeleteHangout";
        path = "/tokuly.spaces.v1.HangoutService/DeleteHangout";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.spaces.v1.DeleteHangoutRequest";
        responseType = "tokuly.spaces.v1.DeleteHangoutResponse";
        deprecated = false;
      };
      "GetHangout" = {
        camelName = "getHangout";
        fullName = "tokuly.spaces.v1.HangoutService/GetHangout";
        path = "/tokuly.spaces.v1.HangoutService/GetHangout";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.spaces.v1.GetHangoutRequest";
        responseType = "tokuly.spaces.v1.GetHangoutResponse";
        deprecated = false;
      };
      "InviteToHangout" = {
        camelName = "inviteToHangout";
        fullName = "tokuly.spaces.v1.HangoutService/InviteToHangout";
        path = "/tokuly.spaces.v1.HangoutService/InviteToHangout";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.spaces.v1.InviteToHangoutRequest";
        responseType = "tokuly.spaces.v1.InviteToHangoutResponse";
        deprecated = false;
      };
      "JoinHangout" = {
        camelName = "joinHangout";
        fullName = "tokuly.spaces.v1.HangoutService/JoinHangout";
        path = "/tokuly.spaces.v1.HangoutService/JoinHangout";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.spaces.v1.JoinHangoutRequest";
        responseType = "tokuly.spaces.v1.JoinHangoutResponse";
        deprecated = false;
      };
      "LeaveHangout" = {
        camelName = "leaveHangout";
        fullName = "tokuly.spaces.v1.HangoutService/LeaveHangout";
        path = "/tokuly.spaces.v1.HangoutService/LeaveHangout";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.spaces.v1.LeaveHangoutRequest";
        responseType = "tokuly.spaces.v1.LeaveHangoutResponse";
        deprecated = false;
      };
      "ListHangouts" = {
        camelName = "listHangouts";
        fullName = "tokuly.spaces.v1.HangoutService/ListHangouts";
        path = "/tokuly.spaces.v1.HangoutService/ListHangouts";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.spaces.v1.ListHangoutsRequest";
        responseType = "tokuly.spaces.v1.ListHangoutsResponse";
        deprecated = false;
      };
      "QuitHangout" = {
        camelName = "quitHangout";
        fullName = "tokuly.spaces.v1.HangoutService/QuitHangout";
        path = "/tokuly.spaces.v1.HangoutService/QuitHangout";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.spaces.v1.QuitHangoutRequest";
        responseType = "tokuly.spaces.v1.QuitHangoutResponse";
        deprecated = false;
      };
      "RemoveHangoutMember" = {
        camelName = "removeHangoutMember";
        fullName = "tokuly.spaces.v1.HangoutService/RemoveHangoutMember";
        path = "/tokuly.spaces.v1.HangoutService/RemoveHangoutMember";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.spaces.v1.RemoveHangoutMemberRequest";
        responseType = "tokuly.spaces.v1.RemoveHangoutMemberResponse";
        deprecated = false;
      };
      "RespondToHangoutInvite" = {
        camelName = "respondToHangoutInvite";
        fullName = "tokuly.spaces.v1.HangoutService/RespondToHangoutInvite";
        path = "/tokuly.spaces.v1.HangoutService/RespondToHangoutInvite";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.spaces.v1.RespondToHangoutInviteRequest";
        responseType = "tokuly.spaces.v1.RespondToHangoutInviteResponse";
        deprecated = false;
      };
      "SetHangoutMuted" = {
        camelName = "setHangoutMuted";
        fullName = "tokuly.spaces.v1.HangoutService/SetHangoutMuted";
        path = "/tokuly.spaces.v1.HangoutService/SetHangoutMuted";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.spaces.v1.SetHangoutMutedRequest";
        responseType = "tokuly.spaces.v1.SetHangoutMutedResponse";
        deprecated = false;
      };
      "TransferHangout" = {
        camelName = "transferHangout";
        fullName = "tokuly.spaces.v1.HangoutService/TransferHangout";
        path = "/tokuly.spaces.v1.HangoutService/TransferHangout";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.spaces.v1.TransferHangoutRequest";
        responseType = "tokuly.spaces.v1.TransferHangoutResponse";
        deprecated = false;
      };
      "UpdateHangout" = {
        camelName = "updateHangout";
        fullName = "tokuly.spaces.v1.HangoutService/UpdateHangout";
        path = "/tokuly.spaces.v1.HangoutService/UpdateHangout";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.spaces.v1.UpdateHangoutRequest";
        responseType = "tokuly.spaces.v1.UpdateHangoutResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.spaces.v1.SpaceService" = {
    domain = "spaces";
    version = "v1";
    methods = {
      "CancelSpace" = {
        camelName = "cancelSpace";
        fullName = "tokuly.spaces.v1.SpaceService/CancelSpace";
        path = "/tokuly.spaces.v1.SpaceService/CancelSpace";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.spaces.v1.CancelSpaceRequest";
        responseType = "tokuly.spaces.v1.CancelSpaceResponse";
        deprecated = false;
      };
      "CreateSpace" = {
        camelName = "createSpace";
        fullName = "tokuly.spaces.v1.SpaceService/CreateSpace";
        path = "/tokuly.spaces.v1.SpaceService/CreateSpace";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.spaces.v1.CreateSpaceRequest";
        responseType = "tokuly.spaces.v1.CreateSpaceResponse";
        deprecated = false;
      };
      "DeleteSpace" = {
        camelName = "deleteSpace";
        fullName = "tokuly.spaces.v1.SpaceService/DeleteSpace";
        path = "/tokuly.spaces.v1.SpaceService/DeleteSpace";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.spaces.v1.DeleteSpaceRequest";
        responseType = "tokuly.spaces.v1.DeleteSpaceResponse";
        deprecated = false;
      };
      "EndSpace" = {
        camelName = "endSpace";
        fullName = "tokuly.spaces.v1.SpaceService/EndSpace";
        path = "/tokuly.spaces.v1.SpaceService/EndSpace";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.spaces.v1.EndSpaceRequest";
        responseType = "tokuly.spaces.v1.EndSpaceResponse";
        deprecated = false;
      };
      "GetSpace" = {
        camelName = "getSpace";
        fullName = "tokuly.spaces.v1.SpaceService/GetSpace";
        path = "/tokuly.spaces.v1.SpaceService/GetSpace";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.spaces.v1.GetSpaceRequest";
        responseType = "tokuly.spaces.v1.GetSpaceResponse";
        deprecated = false;
      };
      "GetSpacesConfig" = {
        camelName = "getSpacesConfig";
        fullName = "tokuly.spaces.v1.SpaceService/GetSpacesConfig";
        path = "/tokuly.spaces.v1.SpaceService/GetSpacesConfig";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.spaces.v1.GetSpacesConfigRequest";
        responseType = "tokuly.spaces.v1.GetSpacesConfigResponse";
        deprecated = false;
      };
      "InviteToSpace" = {
        camelName = "inviteToSpace";
        fullName = "tokuly.spaces.v1.SpaceService/InviteToSpace";
        path = "/tokuly.spaces.v1.SpaceService/InviteToSpace";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.spaces.v1.InviteToSpaceRequest";
        responseType = "tokuly.spaces.v1.InviteToSpaceResponse";
        deprecated = false;
      };
      "InviteToStage" = {
        camelName = "inviteToStage";
        fullName = "tokuly.spaces.v1.SpaceService/InviteToStage";
        path = "/tokuly.spaces.v1.SpaceService/InviteToStage";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.spaces.v1.InviteToStageRequest";
        responseType = "tokuly.spaces.v1.InviteToStageResponse";
        deprecated = false;
      };
      "JoinSpace" = {
        camelName = "joinSpace";
        fullName = "tokuly.spaces.v1.SpaceService/JoinSpace";
        path = "/tokuly.spaces.v1.SpaceService/JoinSpace";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.spaces.v1.JoinSpaceRequest";
        responseType = "tokuly.spaces.v1.JoinSpaceResponse";
        deprecated = false;
      };
      "LeaveSpace" = {
        camelName = "leaveSpace";
        fullName = "tokuly.spaces.v1.SpaceService/LeaveSpace";
        path = "/tokuly.spaces.v1.SpaceService/LeaveSpace";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.spaces.v1.LeaveSpaceRequest";
        responseType = "tokuly.spaces.v1.LeaveSpaceResponse";
        deprecated = false;
      };
      "ListBans" = {
        camelName = "listBans";
        fullName = "tokuly.spaces.v1.SpaceService/ListBans";
        path = "/tokuly.spaces.v1.SpaceService/ListBans";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.spaces.v1.ListBansRequest";
        responseType = "tokuly.spaces.v1.ListBansResponse";
        deprecated = false;
      };
      "ListFriendsInRooms" = {
        camelName = "listFriendsInRooms";
        fullName = "tokuly.spaces.v1.SpaceService/ListFriendsInRooms";
        path = "/tokuly.spaces.v1.SpaceService/ListFriendsInRooms";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.spaces.v1.ListFriendsInRoomsRequest";
        responseType = "tokuly.spaces.v1.ListFriendsInRoomsResponse";
        deprecated = false;
      };
      "ListLiveSpaces" = {
        camelName = "listLiveSpaces";
        fullName = "tokuly.spaces.v1.SpaceService/ListLiveSpaces";
        path = "/tokuly.spaces.v1.SpaceService/ListLiveSpaces";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.spaces.v1.ListLiveSpacesRequest";
        responseType = "tokuly.spaces.v1.ListLiveSpacesResponse";
        deprecated = false;
      };
      "ListMySpaces" = {
        camelName = "listMySpaces";
        fullName = "tokuly.spaces.v1.SpaceService/ListMySpaces";
        path = "/tokuly.spaces.v1.SpaceService/ListMySpaces";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.spaces.v1.ListMySpacesRequest";
        responseType = "tokuly.spaces.v1.ListMySpacesResponse";
        deprecated = false;
      };
      "ListParticipants" = {
        camelName = "listParticipants";
        fullName = "tokuly.spaces.v1.SpaceService/ListParticipants";
        path = "/tokuly.spaces.v1.SpaceService/ListParticipants";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.spaces.v1.ListParticipantsRequest";
        responseType = "tokuly.spaces.v1.ListParticipantsResponse";
        deprecated = false;
      };
      "ListPopularTags" = {
        camelName = "listPopularTags";
        fullName = "tokuly.spaces.v1.SpaceService/ListPopularTags";
        path = "/tokuly.spaces.v1.SpaceService/ListPopularTags";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.spaces.v1.ListPopularTagsRequest";
        responseType = "tokuly.spaces.v1.ListPopularTagsResponse";
        deprecated = false;
      };
      "ListSpaceInvites" = {
        camelName = "listSpaceInvites";
        fullName = "tokuly.spaces.v1.SpaceService/ListSpaceInvites";
        path = "/tokuly.spaces.v1.SpaceService/ListSpaceInvites";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.spaces.v1.ListSpaceInvitesRequest";
        responseType = "tokuly.spaces.v1.ListSpaceInvitesResponse";
        deprecated = false;
      };
      "ListUpcomingSpaces" = {
        camelName = "listUpcomingSpaces";
        fullName = "tokuly.spaces.v1.SpaceService/ListUpcomingSpaces";
        path = "/tokuly.spaces.v1.SpaceService/ListUpcomingSpaces";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.spaces.v1.ListUpcomingSpacesRequest";
        responseType = "tokuly.spaces.v1.ListUpcomingSpacesResponse";
        deprecated = false;
      };
      "MoveToAudience" = {
        camelName = "moveToAudience";
        fullName = "tokuly.spaces.v1.SpaceService/MoveToAudience";
        path = "/tokuly.spaces.v1.SpaceService/MoveToAudience";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.spaces.v1.MoveToAudienceRequest";
        responseType = "tokuly.spaces.v1.MoveToAudienceResponse";
        deprecated = false;
      };
      "MuteSpeaker" = {
        camelName = "muteSpeaker";
        fullName = "tokuly.spaces.v1.SpaceService/MuteSpeaker";
        path = "/tokuly.spaces.v1.SpaceService/MuteSpeaker";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.spaces.v1.MuteSpeakerRequest";
        responseType = "tokuly.spaces.v1.MuteSpeakerResponse";
        deprecated = false;
      };
      "RemoveParticipant" = {
        camelName = "removeParticipant";
        fullName = "tokuly.spaces.v1.SpaceService/RemoveParticipant";
        path = "/tokuly.spaces.v1.SpaceService/RemoveParticipant";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.spaces.v1.RemoveParticipantRequest";
        responseType = "tokuly.spaces.v1.RemoveParticipantResponse";
        deprecated = false;
      };
      "RespondToStageInvite" = {
        camelName = "respondToStageInvite";
        fullName = "tokuly.spaces.v1.SpaceService/RespondToStageInvite";
        path = "/tokuly.spaces.v1.SpaceService/RespondToStageInvite";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.spaces.v1.RespondToStageInviteRequest";
        responseType = "tokuly.spaces.v1.RespondToStageInviteResponse";
        deprecated = false;
      };
      "RevokeSpaceInvite" = {
        camelName = "revokeSpaceInvite";
        fullName = "tokuly.spaces.v1.SpaceService/RevokeSpaceInvite";
        path = "/tokuly.spaces.v1.SpaceService/RevokeSpaceInvite";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.spaces.v1.RevokeSpaceInviteRequest";
        responseType = "tokuly.spaces.v1.RevokeSpaceInviteResponse";
        deprecated = false;
      };
      "SendReaction" = {
        camelName = "sendReaction";
        fullName = "tokuly.spaces.v1.SpaceService/SendReaction";
        path = "/tokuly.spaces.v1.SpaceService/SendReaction";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.spaces.v1.SendReactionRequest";
        responseType = "tokuly.spaces.v1.SendReactionResponse";
        deprecated = false;
      };
      "SetCohost" = {
        camelName = "setCohost";
        fullName = "tokuly.spaces.v1.SpaceService/SetCohost";
        path = "/tokuly.spaces.v1.SpaceService/SetCohost";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.spaces.v1.SetCohostRequest";
        responseType = "tokuly.spaces.v1.SetCohostResponse";
        deprecated = false;
      };
      "SetHandRaised" = {
        camelName = "setHandRaised";
        fullName = "tokuly.spaces.v1.SpaceService/SetHandRaised";
        path = "/tokuly.spaces.v1.SpaceService/SetHandRaised";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.spaces.v1.SetHandRaisedRequest";
        responseType = "tokuly.spaces.v1.SetHandRaisedResponse";
        deprecated = false;
      };
      "SetPin" = {
        camelName = "setPin";
        fullName = "tokuly.spaces.v1.SpaceService/SetPin";
        path = "/tokuly.spaces.v1.SpaceService/SetPin";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.spaces.v1.SetPinRequest";
        responseType = "tokuly.spaces.v1.SetPinResponse";
        deprecated = false;
      };
      "SetReminder" = {
        camelName = "setReminder";
        fullName = "tokuly.spaces.v1.SpaceService/SetReminder";
        path = "/tokuly.spaces.v1.SpaceService/SetReminder";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.spaces.v1.SetReminderRequest";
        responseType = "tokuly.spaces.v1.SetReminderResponse";
        deprecated = false;
      };
      "StartSpace" = {
        camelName = "startSpace";
        fullName = "tokuly.spaces.v1.SpaceService/StartSpace";
        path = "/tokuly.spaces.v1.SpaceService/StartSpace";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.spaces.v1.StartSpaceRequest";
        responseType = "tokuly.spaces.v1.StartSpaceResponse";
        deprecated = false;
      };
      "TransferHost" = {
        camelName = "transferHost";
        fullName = "tokuly.spaces.v1.SpaceService/TransferHost";
        path = "/tokuly.spaces.v1.SpaceService/TransferHost";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.spaces.v1.TransferHostRequest";
        responseType = "tokuly.spaces.v1.TransferHostResponse";
        deprecated = false;
      };
      "UnbanUser" = {
        camelName = "unbanUser";
        fullName = "tokuly.spaces.v1.SpaceService/UnbanUser";
        path = "/tokuly.spaces.v1.SpaceService/UnbanUser";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.spaces.v1.UnbanUserRequest";
        responseType = "tokuly.spaces.v1.UnbanUserResponse";
        deprecated = false;
      };
      "UpdateSpace" = {
        camelName = "updateSpace";
        fullName = "tokuly.spaces.v1.SpaceService/UpdateSpace";
        path = "/tokuly.spaces.v1.SpaceService/UpdateSpace";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.spaces.v1.UpdateSpaceRequest";
        responseType = "tokuly.spaces.v1.UpdateSpaceResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.stamp.v1.StampLibraryService" = {
    domain = "stamp";
    version = "v1";
    methods = {
      "ClearRecentStamps" = {
        camelName = "clearRecentStamps";
        fullName = "tokuly.stamp.v1.StampLibraryService/ClearRecentStamps";
        path = "/tokuly.stamp.v1.StampLibraryService/ClearRecentStamps";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.stamp.v1.ClearRecentStampsRequest";
        responseType = "tokuly.stamp.v1.ClearRecentStampsResponse";
        deprecated = false;
      };
      "CreatePersonalStamp" = {
        camelName = "createPersonalStamp";
        fullName = "tokuly.stamp.v1.StampLibraryService/CreatePersonalStamp";
        path = "/tokuly.stamp.v1.StampLibraryService/CreatePersonalStamp";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.stamp.v1.CreatePersonalStampRequest";
        responseType = "tokuly.stamp.v1.CreatePersonalStampResponse";
        deprecated = false;
      };
      "CutOutSubject" = {
        camelName = "cutOutSubject";
        fullName = "tokuly.stamp.v1.StampLibraryService/CutOutSubject";
        path = "/tokuly.stamp.v1.StampLibraryService/CutOutSubject";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.stamp.v1.CutOutSubjectRequest";
        responseType = "tokuly.stamp.v1.CutOutSubjectResponse";
        deprecated = false;
      };
      "DeletePersonalStamp" = {
        camelName = "deletePersonalStamp";
        fullName = "tokuly.stamp.v1.StampLibraryService/DeletePersonalStamp";
        path = "/tokuly.stamp.v1.StampLibraryService/DeletePersonalStamp";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.stamp.v1.DeletePersonalStampRequest";
        responseType = "tokuly.stamp.v1.DeletePersonalStampResponse";
        deprecated = false;
      };
      "FavoriteStamp" = {
        camelName = "favoriteStamp";
        fullName = "tokuly.stamp.v1.StampLibraryService/FavoriteStamp";
        path = "/tokuly.stamp.v1.StampLibraryService/FavoriteStamp";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.stamp.v1.FavoriteStampRequest";
        responseType = "tokuly.stamp.v1.FavoriteStampResponse";
        deprecated = false;
      };
      "GetLibrary" = {
        camelName = "getLibrary";
        fullName = "tokuly.stamp.v1.StampLibraryService/GetLibrary";
        path = "/tokuly.stamp.v1.StampLibraryService/GetLibrary";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.stamp.v1.GetLibraryRequest";
        responseType = "tokuly.stamp.v1.GetLibraryResponse";
        deprecated = false;
      };
      "InstallPack" = {
        camelName = "installPack";
        fullName = "tokuly.stamp.v1.StampLibraryService/InstallPack";
        path = "/tokuly.stamp.v1.StampLibraryService/InstallPack";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.stamp.v1.InstallPackRequest";
        responseType = "tokuly.stamp.v1.InstallPackResponse";
        deprecated = false;
      };
      "ListFavoriteStamps" = {
        camelName = "listFavoriteStamps";
        fullName = "tokuly.stamp.v1.StampLibraryService/ListFavoriteStamps";
        path = "/tokuly.stamp.v1.StampLibraryService/ListFavoriteStamps";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.stamp.v1.ListFavoriteStampsRequest";
        responseType = "tokuly.stamp.v1.ListFavoriteStampsResponse";
        deprecated = false;
      };
      "ListInstalledPacks" = {
        camelName = "listInstalledPacks";
        fullName = "tokuly.stamp.v1.StampLibraryService/ListInstalledPacks";
        path = "/tokuly.stamp.v1.StampLibraryService/ListInstalledPacks";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.stamp.v1.ListInstalledPacksRequest";
        responseType = "tokuly.stamp.v1.ListInstalledPacksResponse";
        deprecated = false;
      };
      "ListPersonalStamps" = {
        camelName = "listPersonalStamps";
        fullName = "tokuly.stamp.v1.StampLibraryService/ListPersonalStamps";
        path = "/tokuly.stamp.v1.StampLibraryService/ListPersonalStamps";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.stamp.v1.ListPersonalStampsRequest";
        responseType = "tokuly.stamp.v1.ListPersonalStampsResponse";
        deprecated = false;
      };
      "ListPurchasedPacks" = {
        camelName = "listPurchasedPacks";
        fullName = "tokuly.stamp.v1.StampLibraryService/ListPurchasedPacks";
        path = "/tokuly.stamp.v1.StampLibraryService/ListPurchasedPacks";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.stamp.v1.ListPurchasedPacksRequest";
        responseType = "tokuly.stamp.v1.ListPurchasedPacksResponse";
        deprecated = false;
      };
      "ListRecentStamps" = {
        camelName = "listRecentStamps";
        fullName = "tokuly.stamp.v1.StampLibraryService/ListRecentStamps";
        path = "/tokuly.stamp.v1.StampLibraryService/ListRecentStamps";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.stamp.v1.ListRecentStampsRequest";
        responseType = "tokuly.stamp.v1.ListRecentStampsResponse";
        deprecated = false;
      };
      "ListUsageLog" = {
        camelName = "listUsageLog";
        fullName = "tokuly.stamp.v1.StampLibraryService/ListUsageLog";
        path = "/tokuly.stamp.v1.StampLibraryService/ListUsageLog";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.stamp.v1.ListUsageLogRequest";
        responseType = "tokuly.stamp.v1.ListUsageLogResponse";
        deprecated = false;
      };
      "PurchasePack" = {
        camelName = "purchasePack";
        fullName = "tokuly.stamp.v1.StampLibraryService/PurchasePack";
        path = "/tokuly.stamp.v1.StampLibraryService/PurchasePack";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.stamp.v1.PurchasePackRequest";
        responseType = "tokuly.stamp.v1.PurchasePackResponse";
        deprecated = false;
      };
      "ReorderInstalledPacks" = {
        camelName = "reorderInstalledPacks";
        fullName = "tokuly.stamp.v1.StampLibraryService/ReorderInstalledPacks";
        path = "/tokuly.stamp.v1.StampLibraryService/ReorderInstalledPacks";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.stamp.v1.ReorderInstalledPacksRequest";
        responseType = "tokuly.stamp.v1.ReorderInstalledPacksResponse";
        deprecated = false;
      };
      "ReorderPersonalStamps" = {
        camelName = "reorderPersonalStamps";
        fullName = "tokuly.stamp.v1.StampLibraryService/ReorderPersonalStamps";
        path = "/tokuly.stamp.v1.StampLibraryService/ReorderPersonalStamps";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.stamp.v1.ReorderPersonalStampsRequest";
        responseType = "tokuly.stamp.v1.ReorderPersonalStampsResponse";
        deprecated = false;
      };
      "SaveStamp" = {
        camelName = "saveStamp";
        fullName = "tokuly.stamp.v1.StampLibraryService/SaveStamp";
        path = "/tokuly.stamp.v1.StampLibraryService/SaveStamp";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.stamp.v1.SaveStampRequest";
        responseType = "tokuly.stamp.v1.SaveStampResponse";
        deprecated = false;
      };
      "SearchLibraryStamps" = {
        camelName = "searchLibraryStamps";
        fullName = "tokuly.stamp.v1.StampLibraryService/SearchLibraryStamps";
        path = "/tokuly.stamp.v1.StampLibraryService/SearchLibraryStamps";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.stamp.v1.SearchLibraryStampsRequest";
        responseType = "tokuly.stamp.v1.SearchLibraryStampsResponse";
        deprecated = false;
      };
      "UnfavoriteStamp" = {
        camelName = "unfavoriteStamp";
        fullName = "tokuly.stamp.v1.StampLibraryService/UnfavoriteStamp";
        path = "/tokuly.stamp.v1.StampLibraryService/UnfavoriteStamp";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.stamp.v1.UnfavoriteStampRequest";
        responseType = "tokuly.stamp.v1.UnfavoriteStampResponse";
        deprecated = false;
      };
      "UninstallPack" = {
        camelName = "uninstallPack";
        fullName = "tokuly.stamp.v1.StampLibraryService/UninstallPack";
        path = "/tokuly.stamp.v1.StampLibraryService/UninstallPack";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.stamp.v1.UninstallPackRequest";
        responseType = "tokuly.stamp.v1.UninstallPackResponse";
        deprecated = false;
      };
      "UpdatePersonalStamp" = {
        camelName = "updatePersonalStamp";
        fullName = "tokuly.stamp.v1.StampLibraryService/UpdatePersonalStamp";
        path = "/tokuly.stamp.v1.StampLibraryService/UpdatePersonalStamp";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.stamp.v1.UpdatePersonalStampRequest";
        responseType = "tokuly.stamp.v1.UpdatePersonalStampResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.stamp.v1.StampReviewService" = {
    domain = "stamp";
    version = "v1";
    methods = {
      "ApprovePack" = {
        camelName = "approvePack";
        fullName = "tokuly.stamp.v1.StampReviewService/ApprovePack";
        path = "/tokuly.stamp.v1.StampReviewService/ApprovePack";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.stamp.v1.ApprovePackRequest";
        responseType = "tokuly.stamp.v1.ApprovePackResponse";
        deprecated = false;
      };
      "GetCreatorTrusted" = {
        camelName = "getCreatorTrusted";
        fullName = "tokuly.stamp.v1.StampReviewService/GetCreatorTrusted";
        path = "/tokuly.stamp.v1.StampReviewService/GetCreatorTrusted";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.stamp.v1.GetCreatorTrustedRequest";
        responseType = "tokuly.stamp.v1.GetCreatorTrustedResponse";
        deprecated = false;
      };
      "ListReviewQueue" = {
        camelName = "listReviewQueue";
        fullName = "tokuly.stamp.v1.StampReviewService/ListReviewQueue";
        path = "/tokuly.stamp.v1.StampReviewService/ListReviewQueue";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.stamp.v1.ListReviewQueueRequest";
        responseType = "tokuly.stamp.v1.ListReviewQueueResponse";
        deprecated = false;
      };
      "RejectPack" = {
        camelName = "rejectPack";
        fullName = "tokuly.stamp.v1.StampReviewService/RejectPack";
        path = "/tokuly.stamp.v1.StampReviewService/RejectPack";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.stamp.v1.RejectPackRequest";
        responseType = "tokuly.stamp.v1.RejectPackResponse";
        deprecated = false;
      };
      "SetCreatorTrusted" = {
        camelName = "setCreatorTrusted";
        fullName = "tokuly.stamp.v1.StampReviewService/SetCreatorTrusted";
        path = "/tokuly.stamp.v1.StampReviewService/SetCreatorTrusted";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.stamp.v1.SetCreatorTrustedRequest";
        responseType = "tokuly.stamp.v1.SetCreatorTrustedResponse";
        deprecated = false;
      };
      "SetPackFeatured" = {
        camelName = "setPackFeatured";
        fullName = "tokuly.stamp.v1.StampReviewService/SetPackFeatured";
        path = "/tokuly.stamp.v1.StampReviewService/SetPackFeatured";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.stamp.v1.SetPackFeaturedRequest";
        responseType = "tokuly.stamp.v1.SetPackFeaturedResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.stamp.v1.StampStoreService" = {
    domain = "stamp";
    version = "v1";
    methods = {
      "GetPack" = {
        camelName = "getPack";
        fullName = "tokuly.stamp.v1.StampStoreService/GetPack";
        path = "/tokuly.stamp.v1.StampStoreService/GetPack";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.stamp.v1.GetPackRequest";
        responseType = "tokuly.stamp.v1.GetPackResponse";
        deprecated = false;
      };
      "GetStamp" = {
        camelName = "getStamp";
        fullName = "tokuly.stamp.v1.StampStoreService/GetStamp";
        path = "/tokuly.stamp.v1.StampStoreService/GetStamp";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.stamp.v1.GetStampRequest";
        responseType = "tokuly.stamp.v1.GetStampResponse";
        deprecated = false;
      };
      "GetStoreHome" = {
        camelName = "getStoreHome";
        fullName = "tokuly.stamp.v1.StampStoreService/GetStoreHome";
        path = "/tokuly.stamp.v1.StampStoreService/GetStoreHome";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.stamp.v1.GetStoreHomeRequest";
        responseType = "tokuly.stamp.v1.GetStoreHomeResponse";
        deprecated = false;
      };
      "ListCreatorPacks" = {
        camelName = "listCreatorPacks";
        fullName = "tokuly.stamp.v1.StampStoreService/ListCreatorPacks";
        path = "/tokuly.stamp.v1.StampStoreService/ListCreatorPacks";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.stamp.v1.ListCreatorPacksRequest";
        responseType = "tokuly.stamp.v1.ListCreatorPacksResponse";
        deprecated = false;
      };
      "ListPopularTags" = {
        camelName = "listPopularTags";
        fullName = "tokuly.stamp.v1.StampStoreService/ListPopularTags";
        path = "/tokuly.stamp.v1.StampStoreService/ListPopularTags";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.stamp.v1.ListPopularTagsRequest";
        responseType = "tokuly.stamp.v1.ListPopularTagsResponse";
        deprecated = false;
      };
      "ListStorePacks" = {
        camelName = "listStorePacks";
        fullName = "tokuly.stamp.v1.StampStoreService/ListStorePacks";
        path = "/tokuly.stamp.v1.StampStoreService/ListStorePacks";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.stamp.v1.ListStorePacksRequest";
        responseType = "tokuly.stamp.v1.ListStorePacksResponse";
        deprecated = false;
      };
      "SearchPacks" = {
        camelName = "searchPacks";
        fullName = "tokuly.stamp.v1.StampStoreService/SearchPacks";
        path = "/tokuly.stamp.v1.StampStoreService/SearchPacks";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.stamp.v1.SearchPacksRequest";
        responseType = "tokuly.stamp.v1.SearchPacksResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.stamp.v1.StampStudioService" = {
    domain = "stamp";
    version = "v1";
    methods = {
      "AddStamps" = {
        camelName = "addStamps";
        fullName = "tokuly.stamp.v1.StampStudioService/AddStamps";
        path = "/tokuly.stamp.v1.StampStudioService/AddStamps";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.stamp.v1.AddStampsRequest";
        responseType = "tokuly.stamp.v1.AddStampsResponse";
        deprecated = false;
      };
      "CreatePack" = {
        camelName = "createPack";
        fullName = "tokuly.stamp.v1.StampStudioService/CreatePack";
        path = "/tokuly.stamp.v1.StampStudioService/CreatePack";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.stamp.v1.CreatePackRequest";
        responseType = "tokuly.stamp.v1.CreatePackResponse";
        deprecated = false;
      };
      "DeletePack" = {
        camelName = "deletePack";
        fullName = "tokuly.stamp.v1.StampStudioService/DeletePack";
        path = "/tokuly.stamp.v1.StampStudioService/DeletePack";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.stamp.v1.DeletePackRequest";
        responseType = "tokuly.stamp.v1.DeletePackResponse";
        deprecated = false;
      };
      "GetCreatorProfile" = {
        camelName = "getCreatorProfile";
        fullName = "tokuly.stamp.v1.StampStudioService/GetCreatorProfile";
        path = "/tokuly.stamp.v1.StampStudioService/GetCreatorProfile";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.stamp.v1.GetCreatorProfileRequest";
        responseType = "tokuly.stamp.v1.GetCreatorProfileResponse";
        deprecated = false;
      };
      "GetPackStats" = {
        camelName = "getPackStats";
        fullName = "tokuly.stamp.v1.StampStudioService/GetPackStats";
        path = "/tokuly.stamp.v1.StampStudioService/GetPackStats";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.stamp.v1.GetPackStatsRequest";
        responseType = "tokuly.stamp.v1.GetPackStatsResponse";
        deprecated = false;
      };
      "ListMyPacks" = {
        camelName = "listMyPacks";
        fullName = "tokuly.stamp.v1.StampStudioService/ListMyPacks";
        path = "/tokuly.stamp.v1.StampStudioService/ListMyPacks";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.stamp.v1.ListMyPacksRequest";
        responseType = "tokuly.stamp.v1.ListMyPacksResponse";
        deprecated = false;
      };
      "RemoveStamp" = {
        camelName = "removeStamp";
        fullName = "tokuly.stamp.v1.StampStudioService/RemoveStamp";
        path = "/tokuly.stamp.v1.StampStudioService/RemoveStamp";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.stamp.v1.RemoveStampRequest";
        responseType = "tokuly.stamp.v1.RemoveStampResponse";
        deprecated = false;
      };
      "ReorderStamps" = {
        camelName = "reorderStamps";
        fullName = "tokuly.stamp.v1.StampStudioService/ReorderStamps";
        path = "/tokuly.stamp.v1.StampStudioService/ReorderStamps";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.stamp.v1.ReorderStampsRequest";
        responseType = "tokuly.stamp.v1.ReorderStampsResponse";
        deprecated = false;
      };
      "SubmitPack" = {
        camelName = "submitPack";
        fullName = "tokuly.stamp.v1.StampStudioService/SubmitPack";
        path = "/tokuly.stamp.v1.StampStudioService/SubmitPack";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.stamp.v1.SubmitPackRequest";
        responseType = "tokuly.stamp.v1.SubmitPackResponse";
        deprecated = false;
      };
      "UnpublishPack" = {
        camelName = "unpublishPack";
        fullName = "tokuly.stamp.v1.StampStudioService/UnpublishPack";
        path = "/tokuly.stamp.v1.StampStudioService/UnpublishPack";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.stamp.v1.UnpublishPackRequest";
        responseType = "tokuly.stamp.v1.UnpublishPackResponse";
        deprecated = false;
      };
      "UpdatePack" = {
        camelName = "updatePack";
        fullName = "tokuly.stamp.v1.StampStudioService/UpdatePack";
        path = "/tokuly.stamp.v1.StampStudioService/UpdatePack";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.stamp.v1.UpdatePackRequest";
        responseType = "tokuly.stamp.v1.UpdatePackResponse";
        deprecated = false;
      };
      "UpdateStamp" = {
        camelName = "updateStamp";
        fullName = "tokuly.stamp.v1.StampStudioService/UpdateStamp";
        path = "/tokuly.stamp.v1.StampStudioService/UpdateStamp";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.stamp.v1.UpdateStampRequest";
        responseType = "tokuly.stamp.v1.UpdateStampResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.video.v1.ChannelService" = {
    domain = "video";
    version = "v1";
    methods = {
      "CheckChannelHandle" = {
        camelName = "checkChannelHandle";
        fullName = "tokuly.video.v1.ChannelService/CheckChannelHandle";
        path = "/tokuly.video.v1.ChannelService/CheckChannelHandle";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.video.v1.CheckChannelHandleRequest";
        responseType = "tokuly.video.v1.CheckChannelHandleResponse";
        deprecated = false;
      };
      "CreateChannel" = {
        camelName = "createChannel";
        fullName = "tokuly.video.v1.ChannelService/CreateChannel";
        path = "/tokuly.video.v1.ChannelService/CreateChannel";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.video.v1.CreateChannelRequest";
        responseType = "tokuly.video.v1.CreateChannelResponse";
        deprecated = false;
      };
      "DeleteChannel" = {
        camelName = "deleteChannel";
        fullName = "tokuly.video.v1.ChannelService/DeleteChannel";
        path = "/tokuly.video.v1.ChannelService/DeleteChannel";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.video.v1.DeleteChannelRequest";
        responseType = "tokuly.video.v1.DeleteChannelResponse";
        deprecated = false;
      };
      "GetChannel" = {
        camelName = "getChannel";
        fullName = "tokuly.video.v1.ChannelService/GetChannel";
        path = "/tokuly.video.v1.ChannelService/GetChannel";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.video.v1.GetChannelRequest";
        responseType = "tokuly.video.v1.GetChannelResponse";
        deprecated = false;
      };
      "GetChannelPage" = {
        camelName = "getChannelPage";
        fullName = "tokuly.video.v1.ChannelService/GetChannelPage";
        path = "/tokuly.video.v1.ChannelService/GetChannelPage";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.video.v1.GetChannelPageRequest";
        responseType = "tokuly.video.v1.GetChannelPageResponse";
        deprecated = false;
      };
      "ListChannelVideos" = {
        camelName = "listChannelVideos";
        fullName = "tokuly.video.v1.ChannelService/ListChannelVideos";
        path = "/tokuly.video.v1.ChannelService/ListChannelVideos";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.video.v1.ListChannelVideosRequest";
        responseType = "tokuly.video.v1.ListChannelVideosResponse";
        deprecated = false;
      };
      "ListMyChannels" = {
        camelName = "listMyChannels";
        fullName = "tokuly.video.v1.ChannelService/ListMyChannels";
        path = "/tokuly.video.v1.ChannelService/ListMyChannels";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.video.v1.ListMyChannelsRequest";
        responseType = "tokuly.video.v1.ListMyChannelsResponse";
        deprecated = false;
      };
      "ListRecommendedChannels" = {
        camelName = "listRecommendedChannels";
        fullName = "tokuly.video.v1.ChannelService/ListRecommendedChannels";
        path = "/tokuly.video.v1.ChannelService/ListRecommendedChannels";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.video.v1.ListRecommendedChannelsRequest";
        responseType = "tokuly.video.v1.ListRecommendedChannelsResponse";
        deprecated = false;
      };
      "ListSubscribers" = {
        camelName = "listSubscribers";
        fullName = "tokuly.video.v1.ChannelService/ListSubscribers";
        path = "/tokuly.video.v1.ChannelService/ListSubscribers";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.video.v1.ListSubscribersRequest";
        responseType = "tokuly.video.v1.ListSubscribersResponse";
        deprecated = false;
      };
      "ListSubscriptions" = {
        camelName = "listSubscriptions";
        fullName = "tokuly.video.v1.ChannelService/ListSubscriptions";
        path = "/tokuly.video.v1.ChannelService/ListSubscriptions";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.video.v1.ListSubscriptionsRequest";
        responseType = "tokuly.video.v1.ListSubscriptionsResponse";
        deprecated = false;
      };
      "SetDefaultChannel" = {
        camelName = "setDefaultChannel";
        fullName = "tokuly.video.v1.ChannelService/SetDefaultChannel";
        path = "/tokuly.video.v1.ChannelService/SetDefaultChannel";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.video.v1.SetDefaultChannelRequest";
        responseType = "tokuly.video.v1.SetDefaultChannelResponse";
        deprecated = false;
      };
      "Subscribe" = {
        camelName = "subscribe";
        fullName = "tokuly.video.v1.ChannelService/Subscribe";
        path = "/tokuly.video.v1.ChannelService/Subscribe";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.video.v1.SubscribeRequest";
        responseType = "tokuly.video.v1.SubscribeResponse";
        deprecated = false;
      };
      "Unsubscribe" = {
        camelName = "unsubscribe";
        fullName = "tokuly.video.v1.ChannelService/Unsubscribe";
        path = "/tokuly.video.v1.ChannelService/Unsubscribe";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.video.v1.UnsubscribeRequest";
        responseType = "tokuly.video.v1.UnsubscribeResponse";
        deprecated = false;
      };
      "UpdateChannel" = {
        camelName = "updateChannel";
        fullName = "tokuly.video.v1.ChannelService/UpdateChannel";
        path = "/tokuly.video.v1.ChannelService/UpdateChannel";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.video.v1.UpdateChannelRequest";
        responseType = "tokuly.video.v1.UpdateChannelResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.video.v1.PlaybackService" = {
    domain = "video";
    version = "v1";
    methods = {
      "ClearWatchHistory" = {
        camelName = "clearWatchHistory";
        fullName = "tokuly.video.v1.PlaybackService/ClearWatchHistory";
        path = "/tokuly.video.v1.PlaybackService/ClearWatchHistory";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.video.v1.ClearWatchHistoryRequest";
        responseType = "tokuly.video.v1.ClearWatchHistoryResponse";
        deprecated = false;
      };
      "GetWatchHistorySettings" = {
        camelName = "getWatchHistorySettings";
        fullName = "tokuly.video.v1.PlaybackService/GetWatchHistorySettings";
        path = "/tokuly.video.v1.PlaybackService/GetWatchHistorySettings";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.video.v1.GetWatchHistorySettingsRequest";
        responseType = "tokuly.video.v1.GetWatchHistorySettingsResponse";
        deprecated = false;
      };
      "ListWatchHistory" = {
        camelName = "listWatchHistory";
        fullName = "tokuly.video.v1.PlaybackService/ListWatchHistory";
        path = "/tokuly.video.v1.PlaybackService/ListWatchHistory";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.video.v1.ListWatchHistoryRequest";
        responseType = "tokuly.video.v1.ListWatchHistoryResponse";
        deprecated = false;
      };
      "RemoveWatchHistoryItem" = {
        camelName = "removeWatchHistoryItem";
        fullName = "tokuly.video.v1.PlaybackService/RemoveWatchHistoryItem";
        path = "/tokuly.video.v1.PlaybackService/RemoveWatchHistoryItem";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.video.v1.RemoveWatchHistoryItemRequest";
        responseType = "tokuly.video.v1.RemoveWatchHistoryItemResponse";
        deprecated = false;
      };
      "ReportPlayback" = {
        camelName = "reportPlayback";
        fullName = "tokuly.video.v1.PlaybackService/ReportPlayback";
        path = "/tokuly.video.v1.PlaybackService/ReportPlayback";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.video.v1.ReportPlaybackRequest";
        responseType = "tokuly.video.v1.ReportPlaybackResponse";
        deprecated = false;
      };
      "SetWatchHistoryPaused" = {
        camelName = "setWatchHistoryPaused";
        fullName = "tokuly.video.v1.PlaybackService/SetWatchHistoryPaused";
        path = "/tokuly.video.v1.PlaybackService/SetWatchHistoryPaused";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.video.v1.SetWatchHistoryPausedRequest";
        responseType = "tokuly.video.v1.SetWatchHistoryPausedResponse";
        deprecated = false;
      };
      "StartPlayback" = {
        camelName = "startPlayback";
        fullName = "tokuly.video.v1.PlaybackService/StartPlayback";
        path = "/tokuly.video.v1.PlaybackService/StartPlayback";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.video.v1.StartPlaybackRequest";
        responseType = "tokuly.video.v1.StartPlaybackResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.video.v1.PlaylistService" = {
    domain = "video";
    version = "v1";
    methods = {
      "AddPlaylistItem" = {
        camelName = "addPlaylistItem";
        fullName = "tokuly.video.v1.PlaylistService/AddPlaylistItem";
        path = "/tokuly.video.v1.PlaylistService/AddPlaylistItem";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.video.v1.AddPlaylistItemRequest";
        responseType = "tokuly.video.v1.AddPlaylistItemResponse";
        deprecated = false;
      };
      "CreatePlaylist" = {
        camelName = "createPlaylist";
        fullName = "tokuly.video.v1.PlaylistService/CreatePlaylist";
        path = "/tokuly.video.v1.PlaylistService/CreatePlaylist";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.video.v1.CreatePlaylistRequest";
        responseType = "tokuly.video.v1.CreatePlaylistResponse";
        deprecated = false;
      };
      "DeletePlaylist" = {
        camelName = "deletePlaylist";
        fullName = "tokuly.video.v1.PlaylistService/DeletePlaylist";
        path = "/tokuly.video.v1.PlaylistService/DeletePlaylist";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.video.v1.DeletePlaylistRequest";
        responseType = "tokuly.video.v1.DeletePlaylistResponse";
        deprecated = false;
      };
      "GetPlaylist" = {
        camelName = "getPlaylist";
        fullName = "tokuly.video.v1.PlaylistService/GetPlaylist";
        path = "/tokuly.video.v1.PlaylistService/GetPlaylist";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.video.v1.GetPlaylistRequest";
        responseType = "tokuly.video.v1.GetPlaylistResponse";
        deprecated = false;
      };
      "ListChannelPlaylists" = {
        camelName = "listChannelPlaylists";
        fullName = "tokuly.video.v1.PlaylistService/ListChannelPlaylists";
        path = "/tokuly.video.v1.PlaylistService/ListChannelPlaylists";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.video.v1.ListChannelPlaylistsRequest";
        responseType = "tokuly.video.v1.ListChannelPlaylistsResponse";
        deprecated = false;
      };
      "ListMyPlaylists" = {
        camelName = "listMyPlaylists";
        fullName = "tokuly.video.v1.PlaylistService/ListMyPlaylists";
        path = "/tokuly.video.v1.PlaylistService/ListMyPlaylists";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.video.v1.ListMyPlaylistsRequest";
        responseType = "tokuly.video.v1.ListMyPlaylistsResponse";
        deprecated = false;
      };
      "ListPlaylistItems" = {
        camelName = "listPlaylistItems";
        fullName = "tokuly.video.v1.PlaylistService/ListPlaylistItems";
        path = "/tokuly.video.v1.PlaylistService/ListPlaylistItems";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.video.v1.ListPlaylistItemsRequest";
        responseType = "tokuly.video.v1.ListPlaylistItemsResponse";
        deprecated = false;
      };
      "MovePlaylistItem" = {
        camelName = "movePlaylistItem";
        fullName = "tokuly.video.v1.PlaylistService/MovePlaylistItem";
        path = "/tokuly.video.v1.PlaylistService/MovePlaylistItem";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.video.v1.MovePlaylistItemRequest";
        responseType = "tokuly.video.v1.MovePlaylistItemResponse";
        deprecated = false;
      };
      "RemovePlaylistItem" = {
        camelName = "removePlaylistItem";
        fullName = "tokuly.video.v1.PlaylistService/RemovePlaylistItem";
        path = "/tokuly.video.v1.PlaylistService/RemovePlaylistItem";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.video.v1.RemovePlaylistItemRequest";
        responseType = "tokuly.video.v1.RemovePlaylistItemResponse";
        deprecated = false;
      };
      "UpdatePlaylist" = {
        camelName = "updatePlaylist";
        fullName = "tokuly.video.v1.PlaylistService/UpdatePlaylist";
        path = "/tokuly.video.v1.PlaylistService/UpdatePlaylist";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.video.v1.UpdatePlaylistRequest";
        responseType = "tokuly.video.v1.UpdatePlaylistResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.video.v1.StudioAnalyticsService" = {
    domain = "video";
    version = "v1";
    methods = {
      "GetChannelAnalytics" = {
        camelName = "getChannelAnalytics";
        fullName = "tokuly.video.v1.StudioAnalyticsService/GetChannelAnalytics";
        path = "/tokuly.video.v1.StudioAnalyticsService/GetChannelAnalytics";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.video.v1.GetChannelAnalyticsRequest";
        responseType = "tokuly.video.v1.GetChannelAnalyticsResponse";
        deprecated = false;
      };
      "GetRealtimeAnalytics" = {
        camelName = "getRealtimeAnalytics";
        fullName = "tokuly.video.v1.StudioAnalyticsService/GetRealtimeAnalytics";
        path = "/tokuly.video.v1.StudioAnalyticsService/GetRealtimeAnalytics";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.video.v1.GetRealtimeAnalyticsRequest";
        responseType = "tokuly.video.v1.GetRealtimeAnalyticsResponse";
        deprecated = false;
      };
      "GetVideoAnalytics" = {
        camelName = "getVideoAnalytics";
        fullName = "tokuly.video.v1.StudioAnalyticsService/GetVideoAnalytics";
        path = "/tokuly.video.v1.StudioAnalyticsService/GetVideoAnalytics";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.video.v1.GetVideoAnalyticsRequest";
        responseType = "tokuly.video.v1.GetVideoAnalyticsResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.video.v1.VideoFeedService" = {
    domain = "video";
    version = "v1";
    methods = {
      "GetHomeFeed" = {
        camelName = "getHomeFeed";
        fullName = "tokuly.video.v1.VideoFeedService/GetHomeFeed";
        path = "/tokuly.video.v1.VideoFeedService/GetHomeFeed";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.video.v1.GetHomeFeedRequest";
        responseType = "tokuly.video.v1.GetHomeFeedResponse";
        deprecated = false;
      };
      "GetSubscriptionsFeed" = {
        camelName = "getSubscriptionsFeed";
        fullName = "tokuly.video.v1.VideoFeedService/GetSubscriptionsFeed";
        path = "/tokuly.video.v1.VideoFeedService/GetSubscriptionsFeed";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.video.v1.GetSubscriptionsFeedRequest";
        responseType = "tokuly.video.v1.GetSubscriptionsFeedResponse";
        deprecated = false;
      };
      "ListRelatedVideos" = {
        camelName = "listRelatedVideos";
        fullName = "tokuly.video.v1.VideoFeedService/ListRelatedVideos";
        path = "/tokuly.video.v1.VideoFeedService/ListRelatedVideos";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.video.v1.ListRelatedVideosRequest";
        responseType = "tokuly.video.v1.ListRelatedVideosResponse";
        deprecated = false;
      };
      "ListTrending" = {
        camelName = "listTrending";
        fullName = "tokuly.video.v1.VideoFeedService/ListTrending";
        path = "/tokuly.video.v1.VideoFeedService/ListTrending";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.video.v1.ListTrendingRequest";
        responseType = "tokuly.video.v1.ListTrendingResponse";
        deprecated = false;
      };
      "MarkNotInterested" = {
        camelName = "markNotInterested";
        fullName = "tokuly.video.v1.VideoFeedService/MarkNotInterested";
        path = "/tokuly.video.v1.VideoFeedService/MarkNotInterested";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.video.v1.MarkNotInterestedRequest";
        responseType = "tokuly.video.v1.MarkNotInterestedResponse";
        deprecated = false;
      };
      "UndoNotInterested" = {
        camelName = "undoNotInterested";
        fullName = "tokuly.video.v1.VideoFeedService/UndoNotInterested";
        path = "/tokuly.video.v1.VideoFeedService/UndoNotInterested";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.video.v1.UndoNotInterestedRequest";
        responseType = "tokuly.video.v1.UndoNotInterestedResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.video.v1.VideoService" = {
    domain = "video";
    version = "v1";
    methods = {
      "AddSubtitle" = {
        camelName = "addSubtitle";
        fullName = "tokuly.video.v1.VideoService/AddSubtitle";
        path = "/tokuly.video.v1.VideoService/AddSubtitle";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.video.v1.AddSubtitleRequest";
        responseType = "tokuly.video.v1.AddSubtitleResponse";
        deprecated = false;
      };
      "BatchGetVideos" = {
        camelName = "batchGetVideos";
        fullName = "tokuly.video.v1.VideoService/BatchGetVideos";
        path = "/tokuly.video.v1.VideoService/BatchGetVideos";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.video.v1.BatchGetVideosRequest";
        responseType = "tokuly.video.v1.BatchGetVideosResponse";
        deprecated = false;
      };
      "CreateVideo" = {
        camelName = "createVideo";
        fullName = "tokuly.video.v1.VideoService/CreateVideo";
        path = "/tokuly.video.v1.VideoService/CreateVideo";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.video.v1.CreateVideoRequest";
        responseType = "tokuly.video.v1.CreateVideoResponse";
        deprecated = false;
      };
      "DeleteSubtitle" = {
        camelName = "deleteSubtitle";
        fullName = "tokuly.video.v1.VideoService/DeleteSubtitle";
        path = "/tokuly.video.v1.VideoService/DeleteSubtitle";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.video.v1.DeleteSubtitleRequest";
        responseType = "tokuly.video.v1.DeleteSubtitleResponse";
        deprecated = false;
      };
      "DeleteVideo" = {
        camelName = "deleteVideo";
        fullName = "tokuly.video.v1.VideoService/DeleteVideo";
        path = "/tokuly.video.v1.VideoService/DeleteVideo";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.video.v1.DeleteVideoRequest";
        responseType = "tokuly.video.v1.DeleteVideoResponse";
        deprecated = false;
      };
      "GetVideo" = {
        camelName = "getVideo";
        fullName = "tokuly.video.v1.VideoService/GetVideo";
        path = "/tokuly.video.v1.VideoService/GetVideo";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.video.v1.GetVideoRequest";
        responseType = "tokuly.video.v1.GetVideoResponse";
        deprecated = false;
      };
      "ListStudioVideos" = {
        camelName = "listStudioVideos";
        fullName = "tokuly.video.v1.VideoService/ListStudioVideos";
        path = "/tokuly.video.v1.VideoService/ListStudioVideos";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.video.v1.ListStudioVideosRequest";
        responseType = "tokuly.video.v1.ListStudioVideosResponse";
        deprecated = false;
      };
      "ListSubtitles" = {
        camelName = "listSubtitles";
        fullName = "tokuly.video.v1.VideoService/ListSubtitles";
        path = "/tokuly.video.v1.VideoService/ListSubtitles";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.video.v1.ListSubtitlesRequest";
        responseType = "tokuly.video.v1.ListSubtitlesResponse";
        deprecated = false;
      };
      "PublishVideo" = {
        camelName = "publishVideo";
        fullName = "tokuly.video.v1.VideoService/PublishVideo";
        path = "/tokuly.video.v1.VideoService/PublishVideo";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.video.v1.PublishVideoRequest";
        responseType = "tokuly.video.v1.PublishVideoResponse";
        deprecated = false;
      };
      "RateVideo" = {
        camelName = "rateVideo";
        fullName = "tokuly.video.v1.VideoService/RateVideo";
        path = "/tokuly.video.v1.VideoService/RateVideo";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.video.v1.RateVideoRequest";
        responseType = "tokuly.video.v1.RateVideoResponse";
        deprecated = false;
      };
      "SuggestGames" = {
        camelName = "suggestGames";
        fullName = "tokuly.video.v1.VideoService/SuggestGames";
        path = "/tokuly.video.v1.VideoService/SuggestGames";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.video.v1.SuggestGamesRequest";
        responseType = "tokuly.video.v1.SuggestGamesResponse";
        deprecated = false;
      };
      "UnpublishVideo" = {
        camelName = "unpublishVideo";
        fullName = "tokuly.video.v1.VideoService/UnpublishVideo";
        path = "/tokuly.video.v1.VideoService/UnpublishVideo";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.video.v1.UnpublishVideoRequest";
        responseType = "tokuly.video.v1.UnpublishVideoResponse";
        deprecated = false;
      };
      "UpdateSubtitle" = {
        camelName = "updateSubtitle";
        fullName = "tokuly.video.v1.VideoService/UpdateSubtitle";
        path = "/tokuly.video.v1.VideoService/UpdateSubtitle";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.video.v1.UpdateSubtitleRequest";
        responseType = "tokuly.video.v1.UpdateSubtitleResponse";
        deprecated = false;
      };
      "UpdateVideo" = {
        camelName = "updateVideo";
        fullName = "tokuly.video.v1.VideoService/UpdateVideo";
        path = "/tokuly.video.v1.VideoService/UpdateVideo";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.video.v1.UpdateVideoRequest";
        responseType = "tokuly.video.v1.UpdateVideoResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.video.v1.WatchPartyService" = {
    domain = "video";
    version = "v1";
    methods = {
      "CreateParty" = {
        camelName = "createParty";
        fullName = "tokuly.video.v1.WatchPartyService/CreateParty";
        path = "/tokuly.video.v1.WatchPartyService/CreateParty";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.video.v1.CreatePartyRequest";
        responseType = "tokuly.video.v1.CreatePartyResponse";
        deprecated = false;
      };
      "EndParty" = {
        camelName = "endParty";
        fullName = "tokuly.video.v1.WatchPartyService/EndParty";
        path = "/tokuly.video.v1.WatchPartyService/EndParty";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.video.v1.EndPartyRequest";
        responseType = "tokuly.video.v1.EndPartyResponse";
        deprecated = false;
      };
      "GetParty" = {
        camelName = "getParty";
        fullName = "tokuly.video.v1.WatchPartyService/GetParty";
        path = "/tokuly.video.v1.WatchPartyService/GetParty";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.video.v1.GetPartyRequest";
        responseType = "tokuly.video.v1.GetPartyResponse";
        deprecated = false;
      };
      "HeartbeatParty" = {
        camelName = "heartbeatParty";
        fullName = "tokuly.video.v1.WatchPartyService/HeartbeatParty";
        path = "/tokuly.video.v1.WatchPartyService/HeartbeatParty";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.video.v1.HeartbeatPartyRequest";
        responseType = "tokuly.video.v1.HeartbeatPartyResponse";
        deprecated = false;
      };
      "InviteToParty" = {
        camelName = "inviteToParty";
        fullName = "tokuly.video.v1.WatchPartyService/InviteToParty";
        path = "/tokuly.video.v1.WatchPartyService/InviteToParty";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.video.v1.InviteToPartyRequest";
        responseType = "tokuly.video.v1.InviteToPartyResponse";
        deprecated = false;
      };
      "JoinParty" = {
        camelName = "joinParty";
        fullName = "tokuly.video.v1.WatchPartyService/JoinParty";
        path = "/tokuly.video.v1.WatchPartyService/JoinParty";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.video.v1.JoinPartyRequest";
        responseType = "tokuly.video.v1.JoinPartyResponse";
        deprecated = false;
      };
      "LeaveParty" = {
        camelName = "leaveParty";
        fullName = "tokuly.video.v1.WatchPartyService/LeaveParty";
        path = "/tokuly.video.v1.WatchPartyService/LeaveParty";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.video.v1.LeavePartyRequest";
        responseType = "tokuly.video.v1.LeavePartyResponse";
        deprecated = false;
      };
      "PreviewParty" = {
        camelName = "previewParty";
        fullName = "tokuly.video.v1.WatchPartyService/PreviewParty";
        path = "/tokuly.video.v1.WatchPartyService/PreviewParty";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.video.v1.PreviewPartyRequest";
        responseType = "tokuly.video.v1.PreviewPartyResponse";
        deprecated = false;
      };
      "RemovePartyMember" = {
        camelName = "removePartyMember";
        fullName = "tokuly.video.v1.WatchPartyService/RemovePartyMember";
        path = "/tokuly.video.v1.WatchPartyService/RemovePartyMember";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.video.v1.RemovePartyMemberRequest";
        responseType = "tokuly.video.v1.RemovePartyMemberResponse";
        deprecated = false;
      };
      "SendPartyMessage" = {
        camelName = "sendPartyMessage";
        fullName = "tokuly.video.v1.WatchPartyService/SendPartyMessage";
        path = "/tokuly.video.v1.WatchPartyService/SendPartyMessage";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.video.v1.SendPartyMessageRequest";
        responseType = "tokuly.video.v1.SendPartyMessageResponse";
        deprecated = false;
      };
      "SetPartyMemberRole" = {
        camelName = "setPartyMemberRole";
        fullName = "tokuly.video.v1.WatchPartyService/SetPartyMemberRole";
        path = "/tokuly.video.v1.WatchPartyService/SetPartyMemberRole";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.video.v1.SetPartyMemberRoleRequest";
        responseType = "tokuly.video.v1.SetPartyMemberRoleResponse";
        deprecated = false;
      };
      "SetPartyPlayback" = {
        camelName = "setPartyPlayback";
        fullName = "tokuly.video.v1.WatchPartyService/SetPartyPlayback";
        path = "/tokuly.video.v1.WatchPartyService/SetPartyPlayback";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.video.v1.SetPartyPlaybackRequest";
        responseType = "tokuly.video.v1.SetPartyPlaybackResponse";
        deprecated = false;
      };
      "SetPartyVideo" = {
        camelName = "setPartyVideo";
        fullName = "tokuly.video.v1.WatchPartyService/SetPartyVideo";
        path = "/tokuly.video.v1.WatchPartyService/SetPartyVideo";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.video.v1.SetPartyVideoRequest";
        responseType = "tokuly.video.v1.SetPartyVideoResponse";
        deprecated = false;
      };
      "UpdateParty" = {
        camelName = "updateParty";
        fullName = "tokuly.video.v1.WatchPartyService/UpdateParty";
        path = "/tokuly.video.v1.WatchPartyService/UpdateParty";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.video.v1.UpdatePartyRequest";
        responseType = "tokuly.video.v1.UpdatePartyResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.wallet.v1.EarningsService" = {
    domain = "wallet";
    version = "v1";
    methods = {
      "CancelPayoutRequest" = {
        camelName = "cancelPayoutRequest";
        fullName = "tokuly.wallet.v1.EarningsService/CancelPayoutRequest";
        path = "/tokuly.wallet.v1.EarningsService/CancelPayoutRequest";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.wallet.v1.CancelPayoutRequestRequest";
        responseType = "tokuly.wallet.v1.CancelPayoutRequestResponse";
        deprecated = false;
      };
      "GetEarningsSummary" = {
        camelName = "getEarningsSummary";
        fullName = "tokuly.wallet.v1.EarningsService/GetEarningsSummary";
        path = "/tokuly.wallet.v1.EarningsService/GetEarningsSummary";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.wallet.v1.GetEarningsSummaryRequest";
        responseType = "tokuly.wallet.v1.GetEarningsSummaryResponse";
        deprecated = false;
      };
      "ListPayoutRequests" = {
        camelName = "listPayoutRequests";
        fullName = "tokuly.wallet.v1.EarningsService/ListPayoutRequests";
        path = "/tokuly.wallet.v1.EarningsService/ListPayoutRequests";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.wallet.v1.ListPayoutRequestsRequest";
        responseType = "tokuly.wallet.v1.ListPayoutRequestsResponse";
        deprecated = false;
      };
      "RequestPayout" = {
        camelName = "requestPayout";
        fullName = "tokuly.wallet.v1.EarningsService/RequestPayout";
        path = "/tokuly.wallet.v1.EarningsService/RequestPayout";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.wallet.v1.RequestPayoutRequest";
        responseType = "tokuly.wallet.v1.RequestPayoutResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.wallet.v1.WalletAdminService" = {
    domain = "wallet";
    version = "v1";
    methods = {
      "AdjustBalance" = {
        camelName = "adjustBalance";
        fullName = "tokuly.wallet.v1.WalletAdminService/AdjustBalance";
        path = "/tokuly.wallet.v1.WalletAdminService/AdjustBalance";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.wallet.v1.AdjustBalanceRequest";
        responseType = "tokuly.wallet.v1.AdjustBalanceResponse";
        deprecated = false;
      };
      "ApprovePayout" = {
        camelName = "approvePayout";
        fullName = "tokuly.wallet.v1.WalletAdminService/ApprovePayout";
        path = "/tokuly.wallet.v1.WalletAdminService/ApprovePayout";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.wallet.v1.ApprovePayoutRequest";
        responseType = "tokuly.wallet.v1.ApprovePayoutResponse";
        deprecated = false;
      };
      "GetPayoutRequest" = {
        camelName = "getPayoutRequest";
        fullName = "tokuly.wallet.v1.WalletAdminService/GetPayoutRequest";
        path = "/tokuly.wallet.v1.WalletAdminService/GetPayoutRequest";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.wallet.v1.GetPayoutRequestRequest";
        responseType = "tokuly.wallet.v1.GetPayoutRequestResponse";
        deprecated = false;
      };
      "GetUserWallet" = {
        camelName = "getUserWallet";
        fullName = "tokuly.wallet.v1.WalletAdminService/GetUserWallet";
        path = "/tokuly.wallet.v1.WalletAdminService/GetUserWallet";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.wallet.v1.GetUserWalletRequest";
        responseType = "tokuly.wallet.v1.GetUserWalletResponse";
        deprecated = false;
      };
      "ListAdjustments" = {
        camelName = "listAdjustments";
        fullName = "tokuly.wallet.v1.WalletAdminService/ListAdjustments";
        path = "/tokuly.wallet.v1.WalletAdminService/ListAdjustments";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.wallet.v1.ListAdjustmentsRequest";
        responseType = "tokuly.wallet.v1.ListAdjustmentsResponse";
        deprecated = false;
      };
      "ListAllCoinPackages" = {
        camelName = "listAllCoinPackages";
        fullName = "tokuly.wallet.v1.WalletAdminService/ListAllCoinPackages";
        path = "/tokuly.wallet.v1.WalletAdminService/ListAllCoinPackages";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.wallet.v1.ListAllCoinPackagesRequest";
        responseType = "tokuly.wallet.v1.ListAllCoinPackagesResponse";
        deprecated = false;
      };
      "ListPayoutQueue" = {
        camelName = "listPayoutQueue";
        fullName = "tokuly.wallet.v1.WalletAdminService/ListPayoutQueue";
        path = "/tokuly.wallet.v1.WalletAdminService/ListPayoutQueue";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.wallet.v1.ListPayoutQueueRequest";
        responseType = "tokuly.wallet.v1.ListPayoutQueueResponse";
        deprecated = false;
      };
      "ListUserLedgerEntries" = {
        camelName = "listUserLedgerEntries";
        fullName = "tokuly.wallet.v1.WalletAdminService/ListUserLedgerEntries";
        path = "/tokuly.wallet.v1.WalletAdminService/ListUserLedgerEntries";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.wallet.v1.ListUserLedgerEntriesRequest";
        responseType = "tokuly.wallet.v1.ListUserLedgerEntriesResponse";
        deprecated = false;
      };
      "MarkPayoutPaid" = {
        camelName = "markPayoutPaid";
        fullName = "tokuly.wallet.v1.WalletAdminService/MarkPayoutPaid";
        path = "/tokuly.wallet.v1.WalletAdminService/MarkPayoutPaid";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.wallet.v1.MarkPayoutPaidRequest";
        responseType = "tokuly.wallet.v1.MarkPayoutPaidResponse";
        deprecated = false;
      };
      "RejectPayout" = {
        camelName = "rejectPayout";
        fullName = "tokuly.wallet.v1.WalletAdminService/RejectPayout";
        path = "/tokuly.wallet.v1.WalletAdminService/RejectPayout";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.wallet.v1.RejectPayoutRequest";
        responseType = "tokuly.wallet.v1.RejectPayoutResponse";
        deprecated = false;
      };
      "SaveCoinPackage" = {
        camelName = "saveCoinPackage";
        fullName = "tokuly.wallet.v1.WalletAdminService/SaveCoinPackage";
        path = "/tokuly.wallet.v1.WalletAdminService/SaveCoinPackage";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.wallet.v1.SaveCoinPackageRequest";
        responseType = "tokuly.wallet.v1.SaveCoinPackageResponse";
        deprecated = false;
      };
    };
  };
  "tokuly.wallet.v1.WalletService" = {
    domain = "wallet";
    version = "v1";
    methods = {
      "CancelPurchase" = {
        camelName = "cancelPurchase";
        fullName = "tokuly.wallet.v1.WalletService/CancelPurchase";
        path = "/tokuly.wallet.v1.WalletService/CancelPurchase";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.wallet.v1.CancelPurchaseRequest";
        responseType = "tokuly.wallet.v1.CancelPurchaseResponse";
        deprecated = false;
      };
      "ClaimDailyBonus" = {
        camelName = "claimDailyBonus";
        fullName = "tokuly.wallet.v1.WalletService/ClaimDailyBonus";
        path = "/tokuly.wallet.v1.WalletService/ClaimDailyBonus";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.wallet.v1.ClaimDailyBonusRequest";
        responseType = "tokuly.wallet.v1.ClaimDailyBonusResponse";
        deprecated = false;
      };
      "ConfirmPurchase" = {
        camelName = "confirmPurchase";
        fullName = "tokuly.wallet.v1.WalletService/ConfirmPurchase";
        path = "/tokuly.wallet.v1.WalletService/ConfirmPurchase";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.wallet.v1.ConfirmPurchaseRequest";
        responseType = "tokuly.wallet.v1.ConfirmPurchaseResponse";
        deprecated = false;
      };
      "GetBalance" = {
        camelName = "getBalance";
        fullName = "tokuly.wallet.v1.WalletService/GetBalance";
        path = "/tokuly.wallet.v1.WalletService/GetBalance";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.wallet.v1.GetBalanceRequest";
        responseType = "tokuly.wallet.v1.GetBalanceResponse";
        deprecated = false;
      };
      "GetDailyBonus" = {
        camelName = "getDailyBonus";
        fullName = "tokuly.wallet.v1.WalletService/GetDailyBonus";
        path = "/tokuly.wallet.v1.WalletService/GetDailyBonus";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.wallet.v1.GetDailyBonusRequest";
        responseType = "tokuly.wallet.v1.GetDailyBonusResponse";
        deprecated = false;
      };
      "GetPurchase" = {
        camelName = "getPurchase";
        fullName = "tokuly.wallet.v1.WalletService/GetPurchase";
        path = "/tokuly.wallet.v1.WalletService/GetPurchase";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.wallet.v1.GetPurchaseRequest";
        responseType = "tokuly.wallet.v1.GetPurchaseResponse";
        deprecated = false;
      };
      "GetSpendingLimit" = {
        camelName = "getSpendingLimit";
        fullName = "tokuly.wallet.v1.WalletService/GetSpendingLimit";
        path = "/tokuly.wallet.v1.WalletService/GetSpendingLimit";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.wallet.v1.GetSpendingLimitRequest";
        responseType = "tokuly.wallet.v1.GetSpendingLimitResponse";
        deprecated = false;
      };
      "ListCoinPackages" = {
        camelName = "listCoinPackages";
        fullName = "tokuly.wallet.v1.WalletService/ListCoinPackages";
        path = "/tokuly.wallet.v1.WalletService/ListCoinPackages";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.wallet.v1.ListCoinPackagesRequest";
        responseType = "tokuly.wallet.v1.ListCoinPackagesResponse";
        deprecated = false;
      };
      "ListLedgerEntries" = {
        camelName = "listLedgerEntries";
        fullName = "tokuly.wallet.v1.WalletService/ListLedgerEntries";
        path = "/tokuly.wallet.v1.WalletService/ListLedgerEntries";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.wallet.v1.ListLedgerEntriesRequest";
        responseType = "tokuly.wallet.v1.ListLedgerEntriesResponse";
        deprecated = false;
      };
      "ListPurchases" = {
        camelName = "listPurchases";
        fullName = "tokuly.wallet.v1.WalletService/ListPurchases";
        path = "/tokuly.wallet.v1.WalletService/ListPurchases";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.wallet.v1.ListPurchasesRequest";
        responseType = "tokuly.wallet.v1.ListPurchasesResponse";
        deprecated = false;
      };
      "SetSpendingLimit" = {
        camelName = "setSpendingLimit";
        fullName = "tokuly.wallet.v1.WalletService/SetSpendingLimit";
        path = "/tokuly.wallet.v1.WalletService/SetSpendingLimit";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.wallet.v1.SetSpendingLimitRequest";
        responseType = "tokuly.wallet.v1.SetSpendingLimitResponse";
        deprecated = false;
      };
      "StartPurchase" = {
        camelName = "startPurchase";
        fullName = "tokuly.wallet.v1.WalletService/StartPurchase";
        path = "/tokuly.wallet.v1.WalletService/StartPurchase";
        kind = "unary";
        clientStreaming = false;
        serverStreaming = false;
        requestType = "tokuly.wallet.v1.StartPurchaseRequest";
        responseType = "tokuly.wallet.v1.StartPurchaseResponse";
        deprecated = false;
      };
    };
  };
  };
}
