"""Generated Tokuly host-bridge clients (Tier 3 transport binding).

DO NOT EDIT. Regenerate with:

    python3 tools/generate.py

Source: sdk/catalog/rpcs.json (descriptor sha256 42e2621cf38ffe1ee17df22abe130112efcfddefbd931aa94551f751dbf63f5d).
Covers 123 services / 1156 RPCs.
"""

from __future__ import annotations

from typing import Iterator

try:  # direct use with sdk/brainfuck on sys.path
    from host.client import TokulyClient
except ImportError:  # imported as part of a larger package
    from ..host.client import TokulyClient  # type: ignore[no-redef]


class AnnouncementService:
    """Host client for ``tokuly.admin.v1.AnnouncementService``."""

    SERVICE = "tokuly.admin.v1.AnnouncementService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def list_announcements(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.admin.v1.AnnouncementService/ListAnnouncements``."""
        return self._client.call(self.SERVICE, "ListAnnouncements", body or {})

    def get_announcement(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.admin.v1.AnnouncementService/GetAnnouncement``."""
        return self._client.call(self.SERVICE, "GetAnnouncement", body or {})

    def list_managed_announcements(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.admin.v1.AnnouncementService/ListManagedAnnouncements``."""
        return self._client.call(self.SERVICE, "ListManagedAnnouncements", body or {})

    def get_managed_announcement(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.admin.v1.AnnouncementService/GetManagedAnnouncement``."""
        return self._client.call(self.SERVICE, "GetManagedAnnouncement", body or {})

    def create_announcement(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.admin.v1.AnnouncementService/CreateAnnouncement``."""
        return self._client.call(self.SERVICE, "CreateAnnouncement", body or {})

    def update_announcement(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.admin.v1.AnnouncementService/UpdateAnnouncement``."""
        return self._client.call(self.SERVICE, "UpdateAnnouncement", body or {})

    def publish_announcement(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.admin.v1.AnnouncementService/PublishAnnouncement``."""
        return self._client.call(self.SERVICE, "PublishAnnouncement", body or {})

    def unpublish_announcement(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.admin.v1.AnnouncementService/UnpublishAnnouncement``."""
        return self._client.call(self.SERVICE, "UnpublishAnnouncement", body or {})

    def delete_announcement(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.admin.v1.AnnouncementService/DeleteAnnouncement``."""
        return self._client.call(self.SERVICE, "DeleteAnnouncement", body or {})

class FeatureFlagService:
    """Host client for ``tokuly.admin.v1.FeatureFlagService``."""

    SERVICE = "tokuly.admin.v1.FeatureFlagService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def list_flags(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.admin.v1.FeatureFlagService/ListFlags``."""
        return self._client.call(self.SERVICE, "ListFlags", body or {})

    def create_flag(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.admin.v1.FeatureFlagService/CreateFlag``."""
        return self._client.call(self.SERVICE, "CreateFlag", body or {})

    def update_flag(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.admin.v1.FeatureFlagService/UpdateFlag``."""
        return self._client.call(self.SERVICE, "UpdateFlag", body or {})

    def delete_flag(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.admin.v1.FeatureFlagService/DeleteFlag``."""
        return self._client.call(self.SERVICE, "DeleteFlag", body or {})

    def evaluate_flags(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.admin.v1.FeatureFlagService/EvaluateFlags``."""
        return self._client.call(self.SERVICE, "EvaluateFlags", body or {})

class ModerationService:
    """Host client for ``tokuly.admin.v1.ModerationService``."""

    SERVICE = "tokuly.admin.v1.ModerationService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def list_cases(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.admin.v1.ModerationService/ListCases``."""
        return self._client.call(self.SERVICE, "ListCases", body or {})

    def get_case(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.admin.v1.ModerationService/GetCase``."""
        return self._client.call(self.SERVICE, "GetCase", body or {})

    def get_reported_profile(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.admin.v1.ModerationService/GetReportedProfile``."""
        return self._client.call(self.SERVICE, "GetReportedProfile", body or {})

    def list_case_reports(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.admin.v1.ModerationService/ListCaseReports``."""
        return self._client.call(self.SERVICE, "ListCaseReports", body or {})

    def assign_case(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.admin.v1.ModerationService/AssignCase``."""
        return self._client.call(self.SERVICE, "AssignCase", body or {})

    def add_case_note(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.admin.v1.ModerationService/AddCaseNote``."""
        return self._client.call(self.SERVICE, "AddCaseNote", body or {})

    def resolve_case(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.admin.v1.ModerationService/ResolveCase``."""
        return self._client.call(self.SERVICE, "ResolveCase", body or {})

    def reopen_case(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.admin.v1.ModerationService/ReopenCase``."""
        return self._client.call(self.SERVICE, "ReopenCase", body or {})

    def takedown_content(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.admin.v1.ModerationService/TakedownContent``."""
        return self._client.call(self.SERVICE, "TakedownContent", body or {})

    def list_moderation_actions(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.admin.v1.ModerationService/ListModerationActions``."""
        return self._client.call(self.SERVICE, "ListModerationActions", body or {})

class ServerSettingsService:
    """Host client for ``tokuly.admin.v1.ServerSettingsService``."""

    SERVICE = "tokuly.admin.v1.ServerSettingsService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def list_server_settings(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.admin.v1.ServerSettingsService/ListServerSettings``."""
        return self._client.call(self.SERVICE, "ListServerSettings", body or {})

    def update_server_setting(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.admin.v1.ServerSettingsService/UpdateServerSetting``."""
        return self._client.call(self.SERVICE, "UpdateServerSetting", body or {})

    def export_server_settings(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.admin.v1.ServerSettingsService/ExportServerSettings``."""
        return self._client.call(self.SERVICE, "ExportServerSettings", body or {})

    def list_server_setting_changes(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.admin.v1.ServerSettingsService/ListServerSettingChanges``."""
        return self._client.call(self.SERVICE, "ListServerSettingChanges", body or {})

class SystemService:
    """Host client for ``tokuly.admin.v1.SystemService``."""

    SERVICE = "tokuly.admin.v1.SystemService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def get_server_stats(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.admin.v1.SystemService/GetServerStats``."""
        return self._client.call(self.SERVICE, "GetServerStats", body or {})

    def list_audit_log(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.admin.v1.SystemService/ListAuditLog``."""
        return self._client.call(self.SERVICE, "ListAuditLog", body or {})

    def list_dead_letters(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.admin.v1.SystemService/ListDeadLetters``."""
        return self._client.call(self.SERVICE, "ListDeadLetters", body or {})

    def redrive_dead_letters(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.admin.v1.SystemService/RedriveDeadLetters``."""
        return self._client.call(self.SERVICE, "RedriveDeadLetters", body or {})

class UserAdminService:
    """Host client for ``tokuly.admin.v1.UserAdminService``."""

    SERVICE = "tokuly.admin.v1.UserAdminService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def search_users(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.admin.v1.UserAdminService/SearchUsers``."""
        return self._client.call(self.SERVICE, "SearchUsers", body or {})

    def get_user(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.admin.v1.UserAdminService/GetUser``."""
        return self._client.call(self.SERVICE, "GetUser", body or {})

    def warn_user(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.admin.v1.UserAdminService/WarnUser``."""
        return self._client.call(self.SERVICE, "WarnUser", body or {})

    def suspend_user(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.admin.v1.UserAdminService/SuspendUser``."""
        return self._client.call(self.SERVICE, "SuspendUser", body or {})

    def unsuspend_user(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.admin.v1.UserAdminService/UnsuspendUser``."""
        return self._client.call(self.SERVICE, "UnsuspendUser", body or {})

    def set_user_verified(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.admin.v1.UserAdminService/SetUserVerified``."""
        return self._client.call(self.SERVICE, "SetUserVerified", body or {})

    def set_user_roles(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.admin.v1.UserAdminService/SetUserRoles``."""
        return self._client.call(self.SERVICE, "SetUserRoles", body or {})

    def revoke_user_sessions(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.admin.v1.UserAdminService/RevokeUserSessions``."""
        return self._client.call(self.SERVICE, "RevokeUserSessions", body or {})

class AskModerationService:
    """Host client for ``tokuly.ask.v1.AskModerationService``."""

    SERVICE = "tokuly.ask.v1.AskModerationService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def inspect_question(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.ask.v1.AskModerationService/InspectQuestion``."""
        return self._client.call(self.SERVICE, "InspectQuestion", body or {})

    def inspect_prompt_response(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.ask.v1.AskModerationService/InspectPromptResponse``."""
        return self._client.call(self.SERVICE, "InspectPromptResponse", body or {})

    def inspect_flame(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.ask.v1.AskModerationService/InspectFlame``."""
        return self._client.call(self.SERVICE, "InspectFlame", body or {})

    def list_poll_questions(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.ask.v1.AskModerationService/ListPollQuestions``."""
        return self._client.call(self.SERVICE, "ListPollQuestions", body or {})

    def add_poll_question(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.ask.v1.AskModerationService/AddPollQuestion``."""
        return self._client.call(self.SERVICE, "AddPollQuestion", body or {})

    def set_poll_question_enabled(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.ask.v1.AskModerationService/SetPollQuestionEnabled``."""
        return self._client.call(self.SERVICE, "SetPollQuestionEnabled", body or {})

class ComplimentService:
    """Host client for ``tokuly.ask.v1.ComplimentService``."""

    SERVICE = "tokuly.ask.v1.ComplimentService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def get_round(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.ask.v1.ComplimentService/GetRound``."""
        return self._client.call(self.SERVICE, "GetRound", body or {})

    def vote(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.ask.v1.ComplimentService/Vote``."""
        return self._client.call(self.SERVICE, "Vote", body or {})

    def skip_poll(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.ask.v1.ComplimentService/SkipPoll``."""
        return self._client.call(self.SERVICE, "SkipPoll", body or {})

    def shuffle_poll(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.ask.v1.ComplimentService/ShufflePoll``."""
        return self._client.call(self.SERVICE, "ShufflePoll", body or {})

    def list_flames(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.ask.v1.ComplimentService/ListFlames``."""
        return self._client.call(self.SERVICE, "ListFlames", body or {})

    def get_flame_summary(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.ask.v1.ComplimentService/GetFlameSummary``."""
        return self._client.call(self.SERVICE, "GetFlameSummary", body or {})

    def mark_flames_seen(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.ask.v1.ComplimentService/MarkFlamesSeen``."""
        return self._client.call(self.SERVICE, "MarkFlamesSeen", body or {})

    def buy_hint(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.ask.v1.ComplimentService/BuyHint``."""
        return self._client.call(self.SERVICE, "BuyHint", body or {})

    def get_top_flames(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.ask.v1.ComplimentService/GetTopFlames``."""
        return self._client.call(self.SERVICE, "GetTopFlames", body or {})

class PromptService:
    """Host client for ``tokuly.ask.v1.PromptService``."""

    SERVICE = "tokuly.ask.v1.PromptService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def create_prompt(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.ask.v1.PromptService/CreatePrompt``."""
        return self._client.call(self.SERVICE, "CreatePrompt", body or {})

    def close_prompt(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.ask.v1.PromptService/ClosePrompt``."""
        return self._client.call(self.SERVICE, "ClosePrompt", body or {})

    def delete_prompt(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.ask.v1.PromptService/DeletePrompt``."""
        return self._client.call(self.SERVICE, "DeletePrompt", body or {})

    def get_prompt(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.ask.v1.PromptService/GetPrompt``."""
        return self._client.call(self.SERVICE, "GetPrompt", body or {})

    def list_prompts(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.ask.v1.PromptService/ListPrompts``."""
        return self._client.call(self.SERVICE, "ListPrompts", body or {})

    def list_friend_prompts(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.ask.v1.PromptService/ListFriendPrompts``."""
        return self._client.call(self.SERVICE, "ListFriendPrompts", body or {})

    def respond_to_prompt(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.ask.v1.PromptService/RespondToPrompt``."""
        return self._client.call(self.SERVICE, "RespondToPrompt", body or {})

    def list_prompt_responses(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.ask.v1.PromptService/ListPromptResponses``."""
        return self._client.call(self.SERVICE, "ListPromptResponses", body or {})

    def list_published_responses(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.ask.v1.PromptService/ListPublishedResponses``."""
        return self._client.call(self.SERVICE, "ListPublishedResponses", body or {})

    def set_response_published(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.ask.v1.PromptService/SetResponsePublished``."""
        return self._client.call(self.SERVICE, "SetResponsePublished", body or {})

    def release_response(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.ask.v1.PromptService/ReleaseResponse``."""
        return self._client.call(self.SERVICE, "ReleaseResponse", body or {})

    def delete_response(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.ask.v1.PromptService/DeleteResponse``."""
        return self._client.call(self.SERVICE, "DeleteResponse", body or {})

class QuestionBoxService:
    """Host client for ``tokuly.ask.v1.QuestionBoxService``."""

    SERVICE = "tokuly.ask.v1.QuestionBoxService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def get_settings(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.ask.v1.QuestionBoxService/GetSettings``."""
        return self._client.call(self.SERVICE, "GetSettings", body or {})

    def update_settings(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.ask.v1.QuestionBoxService/UpdateSettings``."""
        return self._client.call(self.SERVICE, "UpdateSettings", body or {})

    def get_box(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.ask.v1.QuestionBoxService/GetBox``."""
        return self._client.call(self.SERVICE, "GetBox", body or {})

    def ask_question(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.ask.v1.QuestionBoxService/AskQuestion``."""
        return self._client.call(self.SERVICE, "AskQuestion", body or {})

    def list_asked_questions(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.ask.v1.QuestionBoxService/ListAskedQuestions``."""
        return self._client.call(self.SERVICE, "ListAskedQuestions", body or {})

    def withdraw_question(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.ask.v1.QuestionBoxService/WithdrawQuestion``."""
        return self._client.call(self.SERVICE, "WithdrawQuestion", body or {})

    def list_inbox(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.ask.v1.QuestionBoxService/ListInbox``."""
        return self._client.call(self.SERVICE, "ListInbox", body or {})

    def get_inbox_counts(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.ask.v1.QuestionBoxService/GetInboxCounts``."""
        return self._client.call(self.SERVICE, "GetInboxCounts", body or {})

    def mark_questions_read(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.ask.v1.QuestionBoxService/MarkQuestionsRead``."""
        return self._client.call(self.SERVICE, "MarkQuestionsRead", body or {})

    def move_question(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.ask.v1.QuestionBoxService/MoveQuestion``."""
        return self._client.call(self.SERVICE, "MoveQuestion", body or {})

    def delete_question(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.ask.v1.QuestionBoxService/DeleteQuestion``."""
        return self._client.call(self.SERVICE, "DeleteQuestion", body or {})

    def answer_question(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.ask.v1.QuestionBoxService/AnswerQuestion``."""
        return self._client.call(self.SERVICE, "AnswerQuestion", body or {})

    def update_answer(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.ask.v1.QuestionBoxService/UpdateAnswer``."""
        return self._client.call(self.SERVICE, "UpdateAnswer", body or {})

    def delete_answer(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.ask.v1.QuestionBoxService/DeleteAnswer``."""
        return self._client.call(self.SERVICE, "DeleteAnswer", body or {})

    def list_answers(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.ask.v1.QuestionBoxService/ListAnswers``."""
        return self._client.call(self.SERVICE, "ListAnswers", body or {})

    def get_question(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.ask.v1.QuestionBoxService/GetQuestion``."""
        return self._client.call(self.SERVICE, "GetQuestion", body or {})

    def block_sender(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.ask.v1.QuestionBoxService/BlockSender``."""
        return self._client.call(self.SERVICE, "BlockSender", body or {})

    def list_sender_blocks(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.ask.v1.QuestionBoxService/ListSenderBlocks``."""
        return self._client.call(self.SERVICE, "ListSenderBlocks", body or {})

    def unblock_sender(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.ask.v1.QuestionBoxService/UnblockSender``."""
        return self._client.call(self.SERVICE, "UnblockSender", body or {})

class AssistAdminService:
    """Host client for ``tokuly.chat.v1.AssistAdminService``."""

    SERVICE = "tokuly.chat.v1.AssistAdminService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def get_assist_instance(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.chat.v1.AssistAdminService/GetAssistInstance``."""
        return self._client.call(self.SERVICE, "GetAssistInstance", body or {})

    def update_assist_provider(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.chat.v1.AssistAdminService/UpdateAssistProvider``."""
        return self._client.call(self.SERVICE, "UpdateAssistProvider", body or {})

    def set_default_assist_provider(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.chat.v1.AssistAdminService/SetDefaultAssistProvider``."""
        return self._client.call(self.SERVICE, "SetDefaultAssistProvider", body or {})

class AssistService:
    """Host client for ``tokuly.chat.v1.AssistService``."""

    SERVICE = "tokuly.chat.v1.AssistService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def rewrite_draft(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.chat.v1.AssistService/RewriteDraft``."""
        return self._client.call(self.SERVICE, "RewriteDraft", body or {})

    def suggest_replies(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.chat.v1.AssistService/SuggestReplies``."""
        return self._client.call(self.SERVICE, "SuggestReplies", body or {})

    def translate_message(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.chat.v1.AssistService/TranslateMessage``."""
        return self._client.call(self.SERVICE, "TranslateMessage", body or {})

    def get_assist_settings(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.chat.v1.AssistService/GetAssistSettings``."""
        return self._client.call(self.SERVICE, "GetAssistSettings", body or {})

    def choose_assist_provider(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.chat.v1.AssistService/ChooseAssistProvider``."""
        return self._client.call(self.SERVICE, "ChooseAssistProvider", body or {})

    def set_own_api_key(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.chat.v1.AssistService/SetOwnApiKey``."""
        return self._client.call(self.SERVICE, "SetOwnApiKey", body or {})

    def remove_own_api_key(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.chat.v1.AssistService/RemoveOwnApiKey``."""
        return self._client.call(self.SERVICE, "RemoveOwnApiKey", body or {})

    def set_ai_message_consent(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.chat.v1.AssistService/SetAiMessageConsent``."""
        return self._client.call(self.SERVICE, "SetAiMessageConsent", body or {})

    def open_bot_conversation(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.chat.v1.AssistService/OpenBotConversation``."""
        return self._client.call(self.SERVICE, "OpenBotConversation", body or {})

    def set_bot_enabled(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.chat.v1.AssistService/SetBotEnabled``."""
        return self._client.call(self.SERVICE, "SetBotEnabled", body or {})

    def set_bot_tool_allowed(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.chat.v1.AssistService/SetBotToolAllowed``."""
        return self._client.call(self.SERVICE, "SetBotToolAllowed", body or {})

class CallService:
    """Host client for ``tokuly.chat.v1.CallService``."""

    SERVICE = "tokuly.chat.v1.CallService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def start_call(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.chat.v1.CallService/StartCall``."""
        return self._client.call(self.SERVICE, "StartCall", body or {})

    def join_call(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.chat.v1.CallService/JoinCall``."""
        return self._client.call(self.SERVICE, "JoinCall", body or {})

    def decline_call(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.chat.v1.CallService/DeclineCall``."""
        return self._client.call(self.SERVICE, "DeclineCall", body or {})

    def leave_call(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.chat.v1.CallService/LeaveCall``."""
        return self._client.call(self.SERVICE, "LeaveCall", body or {})

    def get_call(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.chat.v1.CallService/GetCall``."""
        return self._client.call(self.SERVICE, "GetCall", body or {})

    def list_calls(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.chat.v1.CallService/ListCalls``."""
        return self._client.call(self.SERVICE, "ListCalls", body or {})

class ConversationService:
    """Host client for ``tokuly.chat.v1.ConversationService``."""

    SERVICE = "tokuly.chat.v1.ConversationService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def get_capabilities(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.chat.v1.ConversationService/GetCapabilities``."""
        return self._client.call(self.SERVICE, "GetCapabilities", body or {})

    def open_direct(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.chat.v1.ConversationService/OpenDirect``."""
        return self._client.call(self.SERVICE, "OpenDirect", body or {})

    def create_group(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.chat.v1.ConversationService/CreateGroup``."""
        return self._client.call(self.SERVICE, "CreateGroup", body or {})

    def get_conversation(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.chat.v1.ConversationService/GetConversation``."""
        return self._client.call(self.SERVICE, "GetConversation", body or {})

    def list_conversations(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.chat.v1.ConversationService/ListConversations``."""
        return self._client.call(self.SERVICE, "ListConversations", body or {})

    def update_group(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.chat.v1.ConversationService/UpdateGroup``."""
        return self._client.call(self.SERVICE, "UpdateGroup", body or {})

    def list_members(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.chat.v1.ConversationService/ListMembers``."""
        return self._client.call(self.SERVICE, "ListMembers", body or {})

    def add_members(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.chat.v1.ConversationService/AddMembers``."""
        return self._client.call(self.SERVICE, "AddMembers", body or {})

    def remove_member(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.chat.v1.ConversationService/RemoveMember``."""
        return self._client.call(self.SERVICE, "RemoveMember", body or {})

    def set_member_role(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.chat.v1.ConversationService/SetMemberRole``."""
        return self._client.call(self.SERVICE, "SetMemberRole", body or {})

    def leave_conversation(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.chat.v1.ConversationService/LeaveConversation``."""
        return self._client.call(self.SERVICE, "LeaveConversation", body or {})

    def update_preferences(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.chat.v1.ConversationService/UpdatePreferences``."""
        return self._client.call(self.SERVICE, "UpdatePreferences", body or {})

    def hide_conversation(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.chat.v1.ConversationService/HideConversation``."""
        return self._client.call(self.SERVICE, "HideConversation", body or {})

    def respond_to_request(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.chat.v1.ConversationService/RespondToRequest``."""
        return self._client.call(self.SERVICE, "RespondToRequest", body or {})

    def mark_read(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.chat.v1.ConversationService/MarkRead``."""
        return self._client.call(self.SERVICE, "MarkRead", body or {})

    def get_unread_counts(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.chat.v1.ConversationService/GetUnreadCounts``."""
        return self._client.call(self.SERVICE, "GetUnreadCounts", body or {})

class MessageService:
    """Host client for ``tokuly.chat.v1.MessageService``."""

    SERVICE = "tokuly.chat.v1.MessageService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def send_message(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.chat.v1.MessageService/SendMessage``."""
        return self._client.call(self.SERVICE, "SendMessage", body or {})

    def send_hello(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.chat.v1.MessageService/SendHello``."""
        return self._client.call(self.SERVICE, "SendHello", body or {})

    def edit_message(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.chat.v1.MessageService/EditMessage``."""
        return self._client.call(self.SERVICE, "EditMessage", body or {})

    def delete_message(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.chat.v1.MessageService/DeleteMessage``."""
        return self._client.call(self.SERVICE, "DeleteMessage", body or {})

    def get_message(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.chat.v1.MessageService/GetMessage``."""
        return self._client.call(self.SERVICE, "GetMessage", body or {})

    def list_messages(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.chat.v1.MessageService/ListMessages``."""
        return self._client.call(self.SERVICE, "ListMessages", body or {})

    def search_messages(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.chat.v1.MessageService/SearchMessages``."""
        return self._client.call(self.SERVICE, "SearchMessages", body or {})

    def forward_messages(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.chat.v1.MessageService/ForwardMessages``."""
        return self._client.call(self.SERVICE, "ForwardMessages", body or {})

    def add_reaction(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.chat.v1.MessageService/AddReaction``."""
        return self._client.call(self.SERVICE, "AddReaction", body or {})

    def remove_reaction(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.chat.v1.MessageService/RemoveReaction``."""
        return self._client.call(self.SERVICE, "RemoveReaction", body or {})

    def list_reactions(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.chat.v1.MessageService/ListReactions``."""
        return self._client.call(self.SERVICE, "ListReactions", body or {})

    def pin_message(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.chat.v1.MessageService/PinMessage``."""
        return self._client.call(self.SERVICE, "PinMessage", body or {})

    def unpin_message(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.chat.v1.MessageService/UnpinMessage``."""
        return self._client.call(self.SERVICE, "UnpinMessage", body or {})

    def list_pinned_messages(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.chat.v1.MessageService/ListPinnedMessages``."""
        return self._client.call(self.SERVICE, "ListPinnedMessages", body or {})

    def list_read_receipts(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.chat.v1.MessageService/ListReadReceipts``."""
        return self._client.call(self.SERVICE, "ListReadReceipts", body or {})

    def list_shared_media(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.chat.v1.MessageService/ListSharedMedia``."""
        return self._client.call(self.SERVICE, "ListSharedMedia", body or {})

class PovService:
    """Host client for ``tokuly.chat.v1.PovService``."""

    SERVICE = "tokuly.chat.v1.PovService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def request_pov(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.chat.v1.PovService/RequestPov``."""
        return self._client.call(self.SERVICE, "RequestPov", body or {})

    def answer_pov(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.chat.v1.PovService/AnswerPov``."""
        return self._client.call(self.SERVICE, "AnswerPov", body or {})

    def decline_pov(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.chat.v1.PovService/DeclinePov``."""
        return self._client.call(self.SERVICE, "DeclinePov", body or {})

    def cancel_pov(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.chat.v1.PovService/CancelPov``."""
        return self._client.call(self.SERVICE, "CancelPov", body or {})

    def save_pov(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.chat.v1.PovService/SavePov``."""
        return self._client.call(self.SERVICE, "SavePov", body or {})

class CommunityBoardService:
    """Host client for ``tokuly.community.v1.CommunityBoardService``."""

    SERVICE = "tokuly.community.v1.CommunityBoardService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def create_channel(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.community.v1.CommunityBoardService/CreateChannel``."""
        return self._client.call(self.SERVICE, "CreateChannel", body or {})

    def update_channel(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.community.v1.CommunityBoardService/UpdateChannel``."""
        return self._client.call(self.SERVICE, "UpdateChannel", body or {})

    def delete_channel(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.community.v1.CommunityBoardService/DeleteChannel``."""
        return self._client.call(self.SERVICE, "DeleteChannel", body or {})

    def reorder_channels(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.community.v1.CommunityBoardService/ReorderChannels``."""
        return self._client.call(self.SERVICE, "ReorderChannels", body or {})

    def list_channels(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.community.v1.CommunityBoardService/ListChannels``."""
        return self._client.call(self.SERVICE, "ListChannels", body or {})

    def create_thread(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.community.v1.CommunityBoardService/CreateThread``."""
        return self._client.call(self.SERVICE, "CreateThread", body or {})

    def get_thread(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.community.v1.CommunityBoardService/GetThread``."""
        return self._client.call(self.SERVICE, "GetThread", body or {})

    def update_thread(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.community.v1.CommunityBoardService/UpdateThread``."""
        return self._client.call(self.SERVICE, "UpdateThread", body or {})

    def delete_thread(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.community.v1.CommunityBoardService/DeleteThread``."""
        return self._client.call(self.SERVICE, "DeleteThread", body or {})

    def list_threads(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.community.v1.CommunityBoardService/ListThreads``."""
        return self._client.call(self.SERVICE, "ListThreads", body or {})

    def list_announcements(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.community.v1.CommunityBoardService/ListAnnouncements``."""
        return self._client.call(self.SERVICE, "ListAnnouncements", body or {})

    def list_followed_threads(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.community.v1.CommunityBoardService/ListFollowedThreads``."""
        return self._client.call(self.SERVICE, "ListFollowedThreads", body or {})

    def pin_thread(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.community.v1.CommunityBoardService/PinThread``."""
        return self._client.call(self.SERVICE, "PinThread", body or {})

    def lock_thread(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.community.v1.CommunityBoardService/LockThread``."""
        return self._client.call(self.SERVICE, "LockThread", body or {})

    def set_announcement(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.community.v1.CommunityBoardService/SetAnnouncement``."""
        return self._client.call(self.SERVICE, "SetAnnouncement", body or {})

    def set_thread_follow(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.community.v1.CommunityBoardService/SetThreadFollow``."""
        return self._client.call(self.SERVICE, "SetThreadFollow", body or {})

    def mark_read(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.community.v1.CommunityBoardService/MarkRead``."""
        return self._client.call(self.SERVICE, "MarkRead", body or {})

    def vote_poll(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.community.v1.CommunityBoardService/VotePoll``."""
        return self._client.call(self.SERVICE, "VotePoll", body or {})

    def close_poll(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.community.v1.CommunityBoardService/ClosePoll``."""
        return self._client.call(self.SERVICE, "ClosePoll", body or {})

    def create_reply(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.community.v1.CommunityBoardService/CreateReply``."""
        return self._client.call(self.SERVICE, "CreateReply", body or {})

    def get_reply(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.community.v1.CommunityBoardService/GetReply``."""
        return self._client.call(self.SERVICE, "GetReply", body or {})

    def update_reply(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.community.v1.CommunityBoardService/UpdateReply``."""
        return self._client.call(self.SERVICE, "UpdateReply", body or {})

    def delete_reply(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.community.v1.CommunityBoardService/DeleteReply``."""
        return self._client.call(self.SERVICE, "DeleteReply", body or {})

    def list_replies(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.community.v1.CommunityBoardService/ListReplies``."""
        return self._client.call(self.SERVICE, "ListReplies", body or {})

class CommunityDiscoveryService:
    """Host client for ``tokuly.community.v1.CommunityDiscoveryService``."""

    SERVICE = "tokuly.community.v1.CommunityDiscoveryService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def list_directory(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.community.v1.CommunityDiscoveryService/ListDirectory``."""
        return self._client.call(self.SERVICE, "ListDirectory", body or {})

    def list_trending(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.community.v1.CommunityDiscoveryService/ListTrending``."""
        return self._client.call(self.SERVICE, "ListTrending", body or {})

    def list_friends_communities(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.community.v1.CommunityDiscoveryService/ListFriendsCommunities``."""
        return self._client.call(self.SERVICE, "ListFriendsCommunities", body or {})

    def list_school_communities(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.community.v1.CommunityDiscoveryService/ListSchoolCommunities``."""
        return self._client.call(self.SERVICE, "ListSchoolCommunities", body or {})

    def list_popular_tags(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.community.v1.CommunityDiscoveryService/ListPopularTags``."""
        return self._client.call(self.SERVICE, "ListPopularTags", body or {})

class CommunityEventService:
    """Host client for ``tokuly.community.v1.CommunityEventService``."""

    SERVICE = "tokuly.community.v1.CommunityEventService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def create_event(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.community.v1.CommunityEventService/CreateEvent``."""
        return self._client.call(self.SERVICE, "CreateEvent", body or {})

    def update_event(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.community.v1.CommunityEventService/UpdateEvent``."""
        return self._client.call(self.SERVICE, "UpdateEvent", body or {})

    def cancel_event(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.community.v1.CommunityEventService/CancelEvent``."""
        return self._client.call(self.SERVICE, "CancelEvent", body or {})

    def delete_event(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.community.v1.CommunityEventService/DeleteEvent``."""
        return self._client.call(self.SERVICE, "DeleteEvent", body or {})

    def get_event(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.community.v1.CommunityEventService/GetEvent``."""
        return self._client.call(self.SERVICE, "GetEvent", body or {})

    def list_events(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.community.v1.CommunityEventService/ListEvents``."""
        return self._client.call(self.SERVICE, "ListEvents", body or {})

    def list_my_events(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.community.v1.CommunityEventService/ListMyEvents``."""
        return self._client.call(self.SERVICE, "ListMyEvents", body or {})

    def rsvp(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.community.v1.CommunityEventService/Rsvp``."""
        return self._client.call(self.SERVICE, "Rsvp", body or {})

    def list_attendees(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.community.v1.CommunityEventService/ListAttendees``."""
        return self._client.call(self.SERVICE, "ListAttendees", body or {})

    def get_check_in_code(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.community.v1.CommunityEventService/GetCheckInCode``."""
        return self._client.call(self.SERVICE, "GetCheckInCode", body or {})

    def check_in(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.community.v1.CommunityEventService/CheckIn``."""
        return self._client.call(self.SERVICE, "CheckIn", body or {})

    def check_in_attendee(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.community.v1.CommunityEventService/CheckInAttendee``."""
        return self._client.call(self.SERVICE, "CheckInAttendee", body or {})

class CommunityModerationService:
    """Host client for ``tokuly.community.v1.CommunityModerationService``."""

    SERVICE = "tokuly.community.v1.CommunityModerationService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def remove_member(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.community.v1.CommunityModerationService/RemoveMember``."""
        return self._client.call(self.SERVICE, "RemoveMember", body or {})

    def ban_member(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.community.v1.CommunityModerationService/BanMember``."""
        return self._client.call(self.SERVICE, "BanMember", body or {})

    def unban_member(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.community.v1.CommunityModerationService/UnbanMember``."""
        return self._client.call(self.SERVICE, "UnbanMember", body or {})

    def list_bans(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.community.v1.CommunityModerationService/ListBans``."""
        return self._client.call(self.SERVICE, "ListBans", body or {})

    def timeout_member(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.community.v1.CommunityModerationService/TimeoutMember``."""
        return self._client.call(self.SERVICE, "TimeoutMember", body or {})

    def clear_timeout(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.community.v1.CommunityModerationService/ClearTimeout``."""
        return self._client.call(self.SERVICE, "ClearTimeout", body or {})

    def get_safety_settings(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.community.v1.CommunityModerationService/GetSafetySettings``."""
        return self._client.call(self.SERVICE, "GetSafetySettings", body or {})

    def update_safety_settings(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.community.v1.CommunityModerationService/UpdateSafetySettings``."""
        return self._client.call(self.SERVICE, "UpdateSafetySettings", body or {})

    def set_slow_mode(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.community.v1.CommunityModerationService/SetSlowMode``."""
        return self._client.call(self.SERVICE, "SetSlowMode", body or {})

    def list_review_queue(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.community.v1.CommunityModerationService/ListReviewQueue``."""
        return self._client.call(self.SERVICE, "ListReviewQueue", body or {})

    def review_post(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.community.v1.CommunityModerationService/ReviewPost``."""
        return self._client.call(self.SERVICE, "ReviewPost", body or {})

    def reveal_author(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.community.v1.CommunityModerationService/RevealAuthor``."""
        return self._client.call(self.SERVICE, "RevealAuthor", body or {})

    def get_content_history(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.community.v1.CommunityModerationService/GetContentHistory``."""
        return self._client.call(self.SERVICE, "GetContentHistory", body or {})

    def list_moderation_log(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.community.v1.CommunityModerationService/ListModerationLog``."""
        return self._client.call(self.SERVICE, "ListModerationLog", body or {})

class CommunityService:
    """Host client for ``tokuly.community.v1.CommunityService``."""

    SERVICE = "tokuly.community.v1.CommunityService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def create_community(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.community.v1.CommunityService/CreateCommunity``."""
        return self._client.call(self.SERVICE, "CreateCommunity", body or {})

    def get_community(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.community.v1.CommunityService/GetCommunity``."""
        return self._client.call(self.SERVICE, "GetCommunity", body or {})

    def update_community(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.community.v1.CommunityService/UpdateCommunity``."""
        return self._client.call(self.SERVICE, "UpdateCommunity", body or {})

    def delete_community(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.community.v1.CommunityService/DeleteCommunity``."""
        return self._client.call(self.SERVICE, "DeleteCommunity", body or {})

    def check_handle(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.community.v1.CommunityService/CheckHandle``."""
        return self._client.call(self.SERVICE, "CheckHandle", body or {})

    def transfer_ownership(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.community.v1.CommunityService/TransferOwnership``."""
        return self._client.call(self.SERVICE, "TransferOwnership", body or {})

    def list_my_communities(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.community.v1.CommunityService/ListMyCommunities``."""
        return self._client.call(self.SERVICE, "ListMyCommunities", body or {})

    def list_user_communities(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.community.v1.CommunityService/ListUserCommunities``."""
        return self._client.call(self.SERVICE, "ListUserCommunities", body or {})

    def join_community(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.community.v1.CommunityService/JoinCommunity``."""
        return self._client.call(self.SERVICE, "JoinCommunity", body or {})

    def preview_invite(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.community.v1.CommunityService/PreviewInvite``."""
        return self._client.call(self.SERVICE, "PreviewInvite", body or {})

    def leave_community(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.community.v1.CommunityService/LeaveCommunity``."""
        return self._client.call(self.SERVICE, "LeaveCommunity", body or {})

    def cancel_join_request(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.community.v1.CommunityService/CancelJoinRequest``."""
        return self._client.call(self.SERVICE, "CancelJoinRequest", body or {})

    def list_join_requests(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.community.v1.CommunityService/ListJoinRequests``."""
        return self._client.call(self.SERVICE, "ListJoinRequests", body or {})

    def respond_join_request(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.community.v1.CommunityService/RespondJoinRequest``."""
        return self._client.call(self.SERVICE, "RespondJoinRequest", body or {})

    def list_members(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.community.v1.CommunityService/ListMembers``."""
        return self._client.call(self.SERVICE, "ListMembers", body or {})

    def get_member(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.community.v1.CommunityService/GetMember``."""
        return self._client.call(self.SERVICE, "GetMember", body or {})

    def set_member_role(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.community.v1.CommunityService/SetMemberRole``."""
        return self._client.call(self.SERVICE, "SetMemberRole", body or {})

    def update_membership(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.community.v1.CommunityService/UpdateMembership``."""
        return self._client.call(self.SERVICE, "UpdateMembership", body or {})

    def create_invite(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.community.v1.CommunityService/CreateInvite``."""
        return self._client.call(self.SERVICE, "CreateInvite", body or {})

    def list_invites(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.community.v1.CommunityService/ListInvites``."""
        return self._client.call(self.SERVICE, "ListInvites", body or {})

    def revoke_invite(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.community.v1.CommunityService/RevokeInvite``."""
        return self._client.call(self.SERVICE, "RevokeInvite", body or {})

class AppService:
    """Host client for ``tokuly.dev.v1.AppService``."""

    SERVICE = "tokuly.dev.v1.AppService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def create_app(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.dev.v1.AppService/CreateApp``."""
        return self._client.call(self.SERVICE, "CreateApp", body or {})

    def update_app(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.dev.v1.AppService/UpdateApp``."""
        return self._client.call(self.SERVICE, "UpdateApp", body or {})

    def get_app(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.dev.v1.AppService/GetApp``."""
        return self._client.call(self.SERVICE, "GetApp", body or {})

    def list_apps(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.dev.v1.AppService/ListApps``."""
        return self._client.call(self.SERVICE, "ListApps", body or {})

    def delete_app(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.dev.v1.AppService/DeleteApp``."""
        return self._client.call(self.SERVICE, "DeleteApp", body or {})

    def rotate_client_secret(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.dev.v1.AppService/RotateClientSecret``."""
        return self._client.call(self.SERVICE, "RotateClientSecret", body or {})

    def list_app_users(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.dev.v1.AppService/ListAppUsers``."""
        return self._client.call(self.SERVICE, "ListAppUsers", body or {})

class AuthorizationService:
    """Host client for ``tokuly.dev.v1.AuthorizationService``."""

    SERVICE = "tokuly.dev.v1.AuthorizationService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def get_public_app(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.dev.v1.AuthorizationService/GetPublicApp``."""
        return self._client.call(self.SERVICE, "GetPublicApp", body or {})

    def get_consent(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.dev.v1.AuthorizationService/GetConsent``."""
        return self._client.call(self.SERVICE, "GetConsent", body or {})

    def approve_authorization(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.dev.v1.AuthorizationService/ApproveAuthorization``."""
        return self._client.call(self.SERVICE, "ApproveAuthorization", body or {})

    def deny_authorization(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.dev.v1.AuthorizationService/DenyAuthorization``."""
        return self._client.call(self.SERVICE, "DenyAuthorization", body or {})

    def get_device_consent(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.dev.v1.AuthorizationService/GetDeviceConsent``."""
        return self._client.call(self.SERVICE, "GetDeviceConsent", body or {})

    def approve_device(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.dev.v1.AuthorizationService/ApproveDevice``."""
        return self._client.call(self.SERVICE, "ApproveDevice", body or {})

    def deny_device(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.dev.v1.AuthorizationService/DenyDevice``."""
        return self._client.call(self.SERVICE, "DenyDevice", body or {})

    def list_authorized_apps(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.dev.v1.AuthorizationService/ListAuthorizedApps``."""
        return self._client.call(self.SERVICE, "ListAuthorizedApps", body or {})

    def revoke_authorized_app(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.dev.v1.AuthorizationService/RevokeAuthorizedApp``."""
        return self._client.call(self.SERVICE, "RevokeAuthorizedApp", body or {})

class BotService:
    """Host client for ``tokuly.dev.v1.BotService``."""

    SERVICE = "tokuly.dev.v1.BotService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def create_bot(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.dev.v1.BotService/CreateBot``."""
        return self._client.call(self.SERVICE, "CreateBot", body or {})

    def get_bot(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.dev.v1.BotService/GetBot``."""
        return self._client.call(self.SERVICE, "GetBot", body or {})

    def list_bots(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.dev.v1.BotService/ListBots``."""
        return self._client.call(self.SERVICE, "ListBots", body or {})

    def update_bot(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.dev.v1.BotService/UpdateBot``."""
        return self._client.call(self.SERVICE, "UpdateBot", body or {})

    def set_bot_disabled(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.dev.v1.BotService/SetBotDisabled``."""
        return self._client.call(self.SERVICE, "SetBotDisabled", body or {})

    def delete_bot(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.dev.v1.BotService/DeleteBot``."""
        return self._client.call(self.SERVICE, "DeleteBot", body or {})

    def create_bot_token(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.dev.v1.BotService/CreateBotToken``."""
        return self._client.call(self.SERVICE, "CreateBotToken", body or {})

    def list_bot_tokens(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.dev.v1.BotService/ListBotTokens``."""
        return self._client.call(self.SERVICE, "ListBotTokens", body or {})

    def revoke_bot_token(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.dev.v1.BotService/RevokeBotToken``."""
        return self._client.call(self.SERVICE, "RevokeBotToken", body or {})

    def offer_bot_transfer(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.dev.v1.BotService/OfferBotTransfer``."""
        return self._client.call(self.SERVICE, "OfferBotTransfer", body or {})

    def list_bot_transfers(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.dev.v1.BotService/ListBotTransfers``."""
        return self._client.call(self.SERVICE, "ListBotTransfers", body or {})

    def accept_bot_transfer(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.dev.v1.BotService/AcceptBotTransfer``."""
        return self._client.call(self.SERVICE, "AcceptBotTransfer", body or {})

    def cancel_bot_transfer(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.dev.v1.BotService/CancelBotTransfer``."""
        return self._client.call(self.SERVICE, "CancelBotTransfer", body or {})

class MiniAppReviewService:
    """Host client for ``tokuly.dev.v1.MiniAppReviewService``."""

    SERVICE = "tokuly.dev.v1.MiniAppReviewService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def list_mini_app_reviews(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.dev.v1.MiniAppReviewService/ListMiniAppReviews``."""
        return self._client.call(self.SERVICE, "ListMiniAppReviews", body or {})

    def review_mini_app(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.dev.v1.MiniAppReviewService/ReviewMiniApp``."""
        return self._client.call(self.SERVICE, "ReviewMiniApp", body or {})

class MiniAppService:
    """Host client for ``tokuly.dev.v1.MiniAppService``."""

    SERVICE = "tokuly.dev.v1.MiniAppService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def list_mini_app_scopes(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.dev.v1.MiniAppService/ListMiniAppScopes``."""
        return self._client.call(self.SERVICE, "ListMiniAppScopes", body or {})

    def get_mini_app_review(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.dev.v1.MiniAppService/GetMiniAppReview``."""
        return self._client.call(self.SERVICE, "GetMiniAppReview", body or {})

    def set_mini_app_manifest(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.dev.v1.MiniAppService/SetMiniAppManifest``."""
        return self._client.call(self.SERVICE, "SetMiniAppManifest", body or {})

    def submit_mini_app(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.dev.v1.MiniAppService/SubmitMiniApp``."""
        return self._client.call(self.SERVICE, "SubmitMiniApp", body or {})

    def delete_mini_app(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.dev.v1.MiniAppService/DeleteMiniApp``."""
        return self._client.call(self.SERVICE, "DeleteMiniApp", body or {})

    def get_mini_app(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.dev.v1.MiniAppService/GetMiniApp``."""
        return self._client.call(self.SERVICE, "GetMiniApp", body or {})

    def list_mini_apps(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.dev.v1.MiniAppService/ListMiniApps``."""
        return self._client.call(self.SERVICE, "ListMiniApps", body or {})

    def grant_mini_app(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.dev.v1.MiniAppService/GrantMiniApp``."""
        return self._client.call(self.SERVICE, "GrantMiniApp", body or {})

    def revoke_mini_app_grant(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.dev.v1.MiniAppService/RevokeMiniAppGrant``."""
        return self._client.call(self.SERVICE, "RevokeMiniAppGrant", body or {})

    def get_mini_app_people(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.dev.v1.MiniAppService/GetMiniAppPeople``."""
        return self._client.call(self.SERVICE, "GetMiniAppPeople", body or {})

    def check_mini_app_friends(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.dev.v1.MiniAppService/CheckMiniAppFriends``."""
        return self._client.call(self.SERVICE, "CheckMiniAppFriends", body or {})

    def start_mini_app_sign_in(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.dev.v1.MiniAppService/StartMiniAppSignIn``."""
        return self._client.call(self.SERVICE, "StartMiniAppSignIn", body or {})

class ReferenceService:
    """Host client for ``tokuly.dev.v1.ReferenceService``."""

    SERVICE = "tokuly.dev.v1.ReferenceService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def list_services(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.dev.v1.ReferenceService/ListServices``."""
        return self._client.call(self.SERVICE, "ListServices", body or {})

    def get_method(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.dev.v1.ReferenceService/GetMethod``."""
        return self._client.call(self.SERVICE, "GetMethod", body or {})

class TokenService:
    """Host client for ``tokuly.dev.v1.TokenService``."""

    SERVICE = "tokuly.dev.v1.TokenService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def list_scopes(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.dev.v1.TokenService/ListScopes``."""
        return self._client.call(self.SERVICE, "ListScopes", body or {})

    def create_token(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.dev.v1.TokenService/CreateToken``."""
        return self._client.call(self.SERVICE, "CreateToken", body or {})

    def list_tokens(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.dev.v1.TokenService/ListTokens``."""
        return self._client.call(self.SERVICE, "ListTokens", body or {})

    def revoke_token(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.dev.v1.TokenService/RevokeToken``."""
        return self._client.call(self.SERVICE, "RevokeToken", body or {})

    def get_current_token(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.dev.v1.TokenService/GetCurrentToken``."""
        return self._client.call(self.SERVICE, "GetCurrentToken", body or {})

class UsageService:
    """Host client for ``tokuly.dev.v1.UsageService``."""

    SERVICE = "tokuly.dev.v1.UsageService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def get_usage(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.dev.v1.UsageService/GetUsage``."""
        return self._client.call(self.SERVICE, "GetUsage", body or {})

class WebhookService:
    """Host client for ``tokuly.dev.v1.WebhookService``."""

    SERVICE = "tokuly.dev.v1.WebhookService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def list_event_types(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.dev.v1.WebhookService/ListEventTypes``."""
        return self._client.call(self.SERVICE, "ListEventTypes", body or {})

    def create_webhook(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.dev.v1.WebhookService/CreateWebhook``."""
        return self._client.call(self.SERVICE, "CreateWebhook", body or {})

    def update_webhook(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.dev.v1.WebhookService/UpdateWebhook``."""
        return self._client.call(self.SERVICE, "UpdateWebhook", body or {})

    def get_webhook(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.dev.v1.WebhookService/GetWebhook``."""
        return self._client.call(self.SERVICE, "GetWebhook", body or {})

    def list_webhooks(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.dev.v1.WebhookService/ListWebhooks``."""
        return self._client.call(self.SERVICE, "ListWebhooks", body or {})

    def delete_webhook(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.dev.v1.WebhookService/DeleteWebhook``."""
        return self._client.call(self.SERVICE, "DeleteWebhook", body or {})

    def rotate_webhook_secret(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.dev.v1.WebhookService/RotateWebhookSecret``."""
        return self._client.call(self.SERVICE, "RotateWebhookSecret", body or {})

    def ping_webhook(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.dev.v1.WebhookService/PingWebhook``."""
        return self._client.call(self.SERVICE, "PingWebhook", body or {})

    def list_deliveries(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.dev.v1.WebhookService/ListDeliveries``."""
        return self._client.call(self.SERVICE, "ListDeliveries", body or {})

    def get_delivery(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.dev.v1.WebhookService/GetDelivery``."""
        return self._client.call(self.SERVICE, "GetDelivery", body or {})

    def replay_delivery(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.dev.v1.WebhookService/ReplayDelivery``."""
        return self._client.call(self.SERVICE, "ReplayDelivery", body or {})

class EmojiAdminService:
    """Host client for ``tokuly.emoji.v1.EmojiAdminService``."""

    SERVICE = "tokuly.emoji.v1.EmojiAdminService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def list_review_queue(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.emoji.v1.EmojiAdminService/ListReviewQueue``."""
        return self._client.call(self.SERVICE, "ListReviewQueue", body or {})

    def approve_emoji(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.emoji.v1.EmojiAdminService/ApproveEmoji``."""
        return self._client.call(self.SERVICE, "ApproveEmoji", body or {})

    def reject_emoji(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.emoji.v1.EmojiAdminService/RejectEmoji``."""
        return self._client.call(self.SERVICE, "RejectEmoji", body or {})

    def list_emoji(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.emoji.v1.EmojiAdminService/ListEmoji``."""
        return self._client.call(self.SERVICE, "ListEmoji", body or {})

    def add_emoji(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.emoji.v1.EmojiAdminService/AddEmoji``."""
        return self._client.call(self.SERVICE, "AddEmoji", body or {})

    def update_emoji(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.emoji.v1.EmojiAdminService/UpdateEmoji``."""
        return self._client.call(self.SERVICE, "UpdateEmoji", body or {})

    def disable_emoji(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.emoji.v1.EmojiAdminService/DisableEmoji``."""
        return self._client.call(self.SERVICE, "DisableEmoji", body or {})

    def enable_emoji(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.emoji.v1.EmojiAdminService/EnableEmoji``."""
        return self._client.call(self.SERVICE, "EnableEmoji", body or {})

    def delete_emoji(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.emoji.v1.EmojiAdminService/DeleteEmoji``."""
        return self._client.call(self.SERVICE, "DeleteEmoji", body or {})

    def bulk_update_emoji(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.emoji.v1.EmojiAdminService/BulkUpdateEmoji``."""
        return self._client.call(self.SERVICE, "BulkUpdateEmoji", body or {})

    def bulk_delete_emoji(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.emoji.v1.EmojiAdminService/BulkDeleteEmoji``."""
        return self._client.call(self.SERVICE, "BulkDeleteEmoji", body or {})

    def set_submitter_trusted(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.emoji.v1.EmojiAdminService/SetSubmitterTrusted``."""
        return self._client.call(self.SERVICE, "SetSubmitterTrusted", body or {})

    def list_trusted_submitters(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.emoji.v1.EmojiAdminService/ListTrustedSubmitters``."""
        return self._client.call(self.SERVICE, "ListTrustedSubmitters", body or {})

    def create_category(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.emoji.v1.EmojiAdminService/CreateCategory``."""
        return self._client.call(self.SERVICE, "CreateCategory", body or {})

    def rename_category(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.emoji.v1.EmojiAdminService/RenameCategory``."""
        return self._client.call(self.SERVICE, "RenameCategory", body or {})

    def reorder_categories(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.emoji.v1.EmojiAdminService/ReorderCategories``."""
        return self._client.call(self.SERVICE, "ReorderCategories", body or {})

    def delete_category(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.emoji.v1.EmojiAdminService/DeleteCategory``."""
        return self._client.call(self.SERVICE, "DeleteCategory", body or {})

    def start_import(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.emoji.v1.EmojiAdminService/StartImport``."""
        return self._client.call(self.SERVICE, "StartImport", body or {})

    def get_import(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.emoji.v1.EmojiAdminService/GetImport``."""
        return self._client.call(self.SERVICE, "GetImport", body or {})

    def list_imports(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.emoji.v1.EmojiAdminService/ListImports``."""
        return self._client.call(self.SERVICE, "ListImports", body or {})

    def start_export(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.emoji.v1.EmojiAdminService/StartExport``."""
        return self._client.call(self.SERVICE, "StartExport", body or {})

    def get_export(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.emoji.v1.EmojiAdminService/GetExport``."""
        return self._client.call(self.SERVICE, "GetExport", body or {})

    def list_exports(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.emoji.v1.EmojiAdminService/ListExports``."""
        return self._client.call(self.SERVICE, "ListExports", body or {})

class EmojiService:
    """Host client for ``tokuly.emoji.v1.EmojiService``."""

    SERVICE = "tokuly.emoji.v1.EmojiService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def get_catalog(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.emoji.v1.EmojiService/GetCatalog``."""
        return self._client.call(self.SERVICE, "GetCatalog", body or {})

    def get_catalog_changes(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.emoji.v1.EmojiService/GetCatalogChanges``."""
        return self._client.call(self.SERVICE, "GetCatalogChanges", body or {})

    def search_emoji(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.emoji.v1.EmojiService/SearchEmoji``."""
        return self._client.call(self.SERVICE, "SearchEmoji", body or {})

    def list_popular_emoji(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.emoji.v1.EmojiService/ListPopularEmoji``."""
        return self._client.call(self.SERVICE, "ListPopularEmoji", body or {})

    def list_newest_emoji(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.emoji.v1.EmojiService/ListNewestEmoji``."""
        return self._client.call(self.SERVICE, "ListNewestEmoji", body or {})

    def get_emoji(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.emoji.v1.EmojiService/GetEmoji``."""
        return self._client.call(self.SERVICE, "GetEmoji", body or {})

    def list_categories(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.emoji.v1.EmojiService/ListCategories``."""
        return self._client.call(self.SERVICE, "ListCategories", body or {})

    def list_author_emoji(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.emoji.v1.EmojiService/ListAuthorEmoji``."""
        return self._client.call(self.SERVICE, "ListAuthorEmoji", body or {})

    def get_deck(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.emoji.v1.EmojiService/GetDeck``."""
        return self._client.call(self.SERVICE, "GetDeck", body or {})

    def set_deck(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.emoji.v1.EmojiService/SetDeck``."""
        return self._client.call(self.SERVICE, "SetDeck", body or {})

    def reset_deck(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.emoji.v1.EmojiService/ResetDeck``."""
        return self._client.call(self.SERVICE, "ResetDeck", body or {})

    def record_use(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.emoji.v1.EmojiService/RecordUse``."""
        return self._client.call(self.SERVICE, "RecordUse", body or {})

    def list_recent_emoji(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.emoji.v1.EmojiService/ListRecentEmoji``."""
        return self._client.call(self.SERVICE, "ListRecentEmoji", body or {})

    def clear_recent_emoji(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.emoji.v1.EmojiService/ClearRecentEmoji``."""
        return self._client.call(self.SERVICE, "ClearRecentEmoji", body or {})

class EmojiSubmissionService:
    """Host client for ``tokuly.emoji.v1.EmojiSubmissionService``."""

    SERVICE = "tokuly.emoji.v1.EmojiSubmissionService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def get_submitter_profile(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.emoji.v1.EmojiSubmissionService/GetSubmitterProfile``."""
        return self._client.call(self.SERVICE, "GetSubmitterProfile", body or {})

    def check_name(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.emoji.v1.EmojiSubmissionService/CheckName``."""
        return self._client.call(self.SERVICE, "CheckName", body or {})

    def submit_emoji(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.emoji.v1.EmojiSubmissionService/SubmitEmoji``."""
        return self._client.call(self.SERVICE, "SubmitEmoji", body or {})

    def update_submission(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.emoji.v1.EmojiSubmissionService/UpdateSubmission``."""
        return self._client.call(self.SERVICE, "UpdateSubmission", body or {})

    def withdraw_submission(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.emoji.v1.EmojiSubmissionService/WithdrawSubmission``."""
        return self._client.call(self.SERVICE, "WithdrawSubmission", body or {})

    def list_my_submissions(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.emoji.v1.EmojiSubmissionService/ListMySubmissions``."""
        return self._client.call(self.SERVICE, "ListMySubmissions", body or {})

class BookmarkService:
    """Host client for ``tokuly.engagement.v1.BookmarkService``."""

    SERVICE = "tokuly.engagement.v1.BookmarkService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def add_bookmark(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.engagement.v1.BookmarkService/AddBookmark``."""
        return self._client.call(self.SERVICE, "AddBookmark", body or {})

    def remove_bookmark(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.engagement.v1.BookmarkService/RemoveBookmark``."""
        return self._client.call(self.SERVICE, "RemoveBookmark", body or {})

    def list_bookmarks(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.engagement.v1.BookmarkService/ListBookmarks``."""
        return self._client.call(self.SERVICE, "ListBookmarks", body or {})

    def list_collections(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.engagement.v1.BookmarkService/ListCollections``."""
        return self._client.call(self.SERVICE, "ListCollections", body or {})

    def create_collection(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.engagement.v1.BookmarkService/CreateCollection``."""
        return self._client.call(self.SERVICE, "CreateCollection", body or {})

    def update_collection(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.engagement.v1.BookmarkService/UpdateCollection``."""
        return self._client.call(self.SERVICE, "UpdateCollection", body or {})

    def delete_collection(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.engagement.v1.BookmarkService/DeleteCollection``."""
        return self._client.call(self.SERVICE, "DeleteCollection", body or {})

class CommentModerationService:
    """Host client for ``tokuly.engagement.v1.CommentModerationService``."""

    SERVICE = "tokuly.engagement.v1.CommentModerationService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def list_received_comments(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.engagement.v1.CommentModerationService/ListReceivedComments``."""
        return self._client.call(self.SERVICE, "ListReceivedComments", body or {})

    def approve_comment(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.engagement.v1.CommentModerationService/ApproveComment``."""
        return self._client.call(self.SERVICE, "ApproveComment", body or {})

    def hide_comment(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.engagement.v1.CommentModerationService/HideComment``."""
        return self._client.call(self.SERVICE, "HideComment", body or {})

    def get_moderation_settings(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.engagement.v1.CommentModerationService/GetModerationSettings``."""
        return self._client.call(self.SERVICE, "GetModerationSettings", body or {})

    def update_moderation_settings(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.engagement.v1.CommentModerationService/UpdateModerationSettings``."""
        return self._client.call(self.SERVICE, "UpdateModerationSettings", body or {})

    def block_commenter(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.engagement.v1.CommentModerationService/BlockCommenter``."""
        return self._client.call(self.SERVICE, "BlockCommenter", body or {})

    def unblock_commenter(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.engagement.v1.CommentModerationService/UnblockCommenter``."""
        return self._client.call(self.SERVICE, "UnblockCommenter", body or {})

    def list_blocked_commenters(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.engagement.v1.CommentModerationService/ListBlockedCommenters``."""
        return self._client.call(self.SERVICE, "ListBlockedCommenters", body or {})

class CommentService:
    """Host client for ``tokuly.engagement.v1.CommentService``."""

    SERVICE = "tokuly.engagement.v1.CommentService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def list_comments(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.engagement.v1.CommentService/ListComments``."""
        return self._client.call(self.SERVICE, "ListComments", body or {})

    def list_replies(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.engagement.v1.CommentService/ListReplies``."""
        return self._client.call(self.SERVICE, "ListReplies", body or {})

    def get_comment(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.engagement.v1.CommentService/GetComment``."""
        return self._client.call(self.SERVICE, "GetComment", body or {})

    def create_comment(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.engagement.v1.CommentService/CreateComment``."""
        return self._client.call(self.SERVICE, "CreateComment", body or {})

    def update_comment(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.engagement.v1.CommentService/UpdateComment``."""
        return self._client.call(self.SERVICE, "UpdateComment", body or {})

    def delete_comment(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.engagement.v1.CommentService/DeleteComment``."""
        return self._client.call(self.SERVICE, "DeleteComment", body or {})

    def pin_comment(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.engagement.v1.CommentService/PinComment``."""
        return self._client.call(self.SERVICE, "PinComment", body or {})

    def unpin_comment(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.engagement.v1.CommentService/UnpinComment``."""
        return self._client.call(self.SERVICE, "UnpinComment", body or {})

    def set_comment_heart(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.engagement.v1.CommentService/SetCommentHeart``."""
        return self._client.call(self.SERVICE, "SetCommentHeart", body or {})

    def list_my_comments(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.engagement.v1.CommentService/ListMyComments``."""
        return self._client.call(self.SERVICE, "ListMyComments", body or {})

class EngagementService:
    """Host client for ``tokuly.engagement.v1.EngagementService``."""

    SERVICE = "tokuly.engagement.v1.EngagementService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def get_engagement(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.engagement.v1.EngagementService/GetEngagement``."""
        return self._client.call(self.SERVICE, "GetEngagement", body or {})

    def batch_get_engagement(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.engagement.v1.EngagementService/BatchGetEngagement``."""
        return self._client.call(self.SERVICE, "BatchGetEngagement", body or {})

    def record_share(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.engagement.v1.EngagementService/RecordShare``."""
        return self._client.call(self.SERVICE, "RecordShare", body or {})

    def get_share_stats(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.engagement.v1.EngagementService/GetShareStats``."""
        return self._client.call(self.SERVICE, "GetShareStats", body or {})

class ReactionService:
    """Host client for ``tokuly.engagement.v1.ReactionService``."""

    SERVICE = "tokuly.engagement.v1.ReactionService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def set_reaction(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.engagement.v1.ReactionService/SetReaction``."""
        return self._client.call(self.SERVICE, "SetReaction", body or {})

    def remove_reaction(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.engagement.v1.ReactionService/RemoveReaction``."""
        return self._client.call(self.SERVICE, "RemoveReaction", body or {})

    def list_reactions(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.engagement.v1.ReactionService/ListReactions``."""
        return self._client.call(self.SERVICE, "ListReactions", body or {})

    def list_my_reactions(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.engagement.v1.ReactionService/ListMyReactions``."""
        return self._client.call(self.SERVICE, "ListMyReactions", body or {})

    def get_reaction_settings(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.engagement.v1.ReactionService/GetReactionSettings``."""
        return self._client.call(self.SERVICE, "GetReactionSettings", body or {})

    def update_reaction_settings(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.engagement.v1.ReactionService/UpdateReactionSettings``."""
        return self._client.call(self.SERVICE, "UpdateReactionSettings", body or {})

class ReportService:
    """Host client for ``tokuly.engagement.v1.ReportService``."""

    SERVICE = "tokuly.engagement.v1.ReportService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def create_report(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.engagement.v1.ReportService/CreateReport``."""
        return self._client.call(self.SERVICE, "CreateReport", body or {})

    def list_my_reports(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.engagement.v1.ReportService/ListMyReports``."""
        return self._client.call(self.SERVICE, "ListMyReports", body or {})

class FederationAdminService:
    """Host client for ``tokuly.federation.v1.FederationAdminService``."""

    SERVICE = "tokuly.federation.v1.FederationAdminService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def list_instances(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.federation.v1.FederationAdminService/ListInstances``."""
        return self._client.call(self.SERVICE, "ListInstances", body or {})

    def set_instance_policy(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.federation.v1.FederationAdminService/SetInstancePolicy``."""
        return self._client.call(self.SERVICE, "SetInstancePolicy", body or {})

    def list_instance_actions(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.federation.v1.FederationAdminService/ListInstanceActions``."""
        return self._client.call(self.SERVICE, "ListInstanceActions", body or {})

class FederationService:
    """Host client for ``tokuly.federation.v1.FederationService``."""

    SERVICE = "tokuly.federation.v1.FederationService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def get_federation_settings(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.federation.v1.FederationService/GetFederationSettings``."""
        return self._client.call(self.SERVICE, "GetFederationSettings", body or {})

    def update_federation_settings(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.federation.v1.FederationService/UpdateFederationSettings``."""
        return self._client.call(self.SERVICE, "UpdateFederationSettings", body or {})

    def rotate_federation_key(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.federation.v1.FederationService/RotateFederationKey``."""
        return self._client.call(self.SERVICE, "RotateFederationKey", body or {})

    def list_remote_followers(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.federation.v1.FederationService/ListRemoteFollowers``."""
        return self._client.call(self.SERVICE, "ListRemoteFollowers", body or {})

    def remove_remote_follower(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.federation.v1.FederationService/RemoveRemoteFollower``."""
        return self._client.call(self.SERVICE, "RemoveRemoteFollower", body or {})

    def look_up_remote_account(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.federation.v1.FederationService/LookUpRemoteAccount``."""
        return self._client.call(self.SERVICE, "LookUpRemoteAccount", body or {})

    def follow_remote_account(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.federation.v1.FederationService/FollowRemoteAccount``."""
        return self._client.call(self.SERVICE, "FollowRemoteAccount", body or {})

    def unfollow_remote_account(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.federation.v1.FederationService/UnfollowRemoteAccount``."""
        return self._client.call(self.SERVICE, "UnfollowRemoteAccount", body or {})

    def list_remote_following(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.federation.v1.FederationService/ListRemoteFollowing``."""
        return self._client.call(self.SERVICE, "ListRemoteFollowing", body or {})

    def block_remote_account(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.federation.v1.FederationService/BlockRemoteAccount``."""
        return self._client.call(self.SERVICE, "BlockRemoteAccount", body or {})

    def unblock_remote_account(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.federation.v1.FederationService/UnblockRemoteAccount``."""
        return self._client.call(self.SERVICE, "UnblockRemoteAccount", body or {})

    def hide_remote_server(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.federation.v1.FederationService/HideRemoteServer``."""
        return self._client.call(self.SERVICE, "HideRemoteServer", body or {})

    def unhide_remote_server(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.federation.v1.FederationService/UnhideRemoteServer``."""
        return self._client.call(self.SERVICE, "UnhideRemoteServer", body or {})

    def list_hidden_remote_servers(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.federation.v1.FederationService/ListHiddenRemoteServers``."""
        return self._client.call(self.SERVICE, "ListHiddenRemoteServers", body or {})

class ActivityService:
    """Host client for ``tokuly.feed.v1.ActivityService``."""

    SERVICE = "tokuly.feed.v1.ActivityService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def list_my_activity(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.feed.v1.ActivityService/ListMyActivity``."""
        return self._client.call(self.SERVICE, "ListMyActivity", body or {})

    def delete_activity(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.feed.v1.ActivityService/DeleteActivity``."""
        return self._client.call(self.SERVICE, "DeleteActivity", body or {})

    def clear_activity(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.feed.v1.ActivityService/ClearActivity``."""
        return self._client.call(self.SERVICE, "ClearActivity", body or {})

    def list_user_activity(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.feed.v1.ActivityService/ListUserActivity``."""
        return self._client.call(self.SERVICE, "ListUserActivity", body or {})

    def list_friends_activity(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.feed.v1.ActivityService/ListFriendsActivity``."""
        return self._client.call(self.SERVICE, "ListFriendsActivity", body or {})

    def get_activity_preferences(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.feed.v1.ActivityService/GetActivityPreferences``."""
        return self._client.call(self.SERVICE, "GetActivityPreferences", body or {})

    def set_activity_kind_visibility(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.feed.v1.ActivityService/SetActivityKindVisibility``."""
        return self._client.call(self.SERVICE, "SetActivityKindVisibility", body or {})

class HomeFeedService:
    """Host client for ``tokuly.feed.v1.HomeFeedService``."""

    SERVICE = "tokuly.feed.v1.HomeFeedService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def list_home_feed(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.feed.v1.HomeFeedService/ListHomeFeed``."""
        return self._client.call(self.SERVICE, "ListHomeFeed", body or {})

class MapStoryService:
    """Host client for ``tokuly.feed.v1.MapStoryService``."""

    SERVICE = "tokuly.feed.v1.MapStoryService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def list_map_stories(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.feed.v1.MapStoryService/ListMapStories``."""
        return self._client.call(self.SERVICE, "ListMapStories", body or {})

    def get_map_story_tray(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.feed.v1.MapStoryService/GetMapStoryTray``."""
        return self._client.call(self.SERVICE, "GetMapStoryTray", body or {})

    def mark_map_story_seen(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.feed.v1.MapStoryService/MarkMapStorySeen``."""
        return self._client.call(self.SERVICE, "MarkMapStorySeen", body or {})

class NewsAdminService:
    """Host client for ``tokuly.feed.v1.NewsAdminService``."""

    SERVICE = "tokuly.feed.v1.NewsAdminService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def list_managed_news_sources(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.feed.v1.NewsAdminService/ListManagedNewsSources``."""
        return self._client.call(self.SERVICE, "ListManagedNewsSources", body or {})

    def create_news_source(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.feed.v1.NewsAdminService/CreateNewsSource``."""
        return self._client.call(self.SERVICE, "CreateNewsSource", body or {})

    def update_news_source(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.feed.v1.NewsAdminService/UpdateNewsSource``."""
        return self._client.call(self.SERVICE, "UpdateNewsSource", body or {})

    def delete_news_source(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.feed.v1.NewsAdminService/DeleteNewsSource``."""
        return self._client.call(self.SERVICE, "DeleteNewsSource", body or {})

    def refresh_news_sources(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.feed.v1.NewsAdminService/RefreshNewsSources``."""
        return self._client.call(self.SERVICE, "RefreshNewsSources", body or {})

    def remove_news_article(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.feed.v1.NewsAdminService/RemoveNewsArticle``."""
        return self._client.call(self.SERVICE, "RemoveNewsArticle", body or {})

class NewsService:
    """Host client for ``tokuly.feed.v1.NewsService``."""

    SERVICE = "tokuly.feed.v1.NewsService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def list_news(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.feed.v1.NewsService/ListNews``."""
        return self._client.call(self.SERVICE, "ListNews", body or {})

    def get_news_article(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.feed.v1.NewsService/GetNewsArticle``."""
        return self._client.call(self.SERVICE, "GetNewsArticle", body or {})

    def record_news_click(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.feed.v1.NewsService/RecordNewsClick``."""
        return self._client.call(self.SERVICE, "RecordNewsClick", body or {})

    def send_news_feedback(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.feed.v1.NewsService/SendNewsFeedback``."""
        return self._client.call(self.SERVICE, "SendNewsFeedback", body or {})

    def list_news_tags(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.feed.v1.NewsService/ListNewsTags``."""
        return self._client.call(self.SERVICE, "ListNewsTags", body or {})

    def reset_news_interests(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.feed.v1.NewsService/ResetNewsInterests``."""
        return self._client.call(self.SERVICE, "ResetNewsInterests", body or {})

    def list_news_sources(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.feed.v1.NewsService/ListNewsSources``."""
        return self._client.call(self.SERVICE, "ListNewsSources", body or {})

    def get_news_training_consent(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.feed.v1.NewsService/GetNewsTrainingConsent``."""
        return self._client.call(self.SERVICE, "GetNewsTrainingConsent", body or {})

    def set_news_training_consent(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.feed.v1.NewsService/SetNewsTrainingConsent``."""
        return self._client.call(self.SERVICE, "SetNewsTrainingConsent", body or {})

class RecapService:
    """Host client for ``tokuly.feed.v1.RecapService``."""

    SERVICE = "tokuly.feed.v1.RecapService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def get_recap(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.feed.v1.RecapService/GetRecap``."""
        return self._client.call(self.SERVICE, "GetRecap", body or {})

class FootprintService:
    """Host client for ``tokuly.geo.v1.FootprintService``."""

    SERVICE = "tokuly.geo.v1.FootprintService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def get_cells(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.geo.v1.FootprintService/GetCells``."""
        return self._client.call(self.SERVICE, "GetCells", body or {})

    def get_stats(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.geo.v1.FootprintService/GetStats``."""
        return self._client.call(self.SERVICE, "GetStats", body or {})

    def get_leaderboard(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.geo.v1.FootprintService/GetLeaderboard``."""
        return self._client.call(self.SERVICE, "GetLeaderboard", body or {})

    def get_recap(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.geo.v1.FootprintService/GetRecap``."""
        return self._client.call(self.SERVICE, "GetRecap", body or {})

class HistoryService:
    """Host client for ``tokuly.geo.v1.HistoryService``."""

    SERVICE = "tokuly.geo.v1.HistoryService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def list_visits(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.geo.v1.HistoryService/ListVisits``."""
        return self._client.call(self.SERVICE, "ListVisits", body or {})

    def list_active_days(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.geo.v1.HistoryService/ListActiveDays``."""
        return self._client.call(self.SERVICE, "ListActiveDays", body or {})

    def get_day(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.geo.v1.HistoryService/GetDay``."""
        return self._client.call(self.SERVICE, "GetDay", body or {})

    def get_route(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.geo.v1.HistoryService/GetRoute``."""
        return self._client.call(self.SERVICE, "GetRoute", body or {})

    def set_day_memo(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.geo.v1.HistoryService/SetDayMemo``."""
        return self._client.call(self.SERVICE, "SetDayMemo", body or {})

    def list_nights(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.geo.v1.HistoryService/ListNights``."""
        return self._client.call(self.SERVICE, "ListNights", body or {})

    def get_stats(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.geo.v1.HistoryService/GetStats``."""
        return self._client.call(self.SERVICE, "GetStats", body or {})

    def delete_history(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.geo.v1.HistoryService/DeleteHistory``."""
        return self._client.call(self.SERVICE, "DeleteHistory", body or {})

class ImportService:
    """Host client for ``tokuly.geo.v1.ImportService``."""

    SERVICE = "tokuly.geo.v1.ImportService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def start_import(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.geo.v1.ImportService/StartImport``."""
        return self._client.call(self.SERVICE, "StartImport", body or {})

    def get_import(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.geo.v1.ImportService/GetImport``."""
        return self._client.call(self.SERVICE, "GetImport", body or {})

    def list_imports(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.geo.v1.ImportService/ListImports``."""
        return self._client.call(self.SERVICE, "ListImports", body or {})

    def set_import_shared(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.geo.v1.ImportService/SetImportShared``."""
        return self._client.call(self.SERVICE, "SetImportShared", body or {})

    def cancel_import(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.geo.v1.ImportService/CancelImport``."""
        return self._client.call(self.SERVICE, "CancelImport", body or {})

    def undo_import(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.geo.v1.ImportService/UndoImport``."""
        return self._client.call(self.SERVICE, "UndoImport", body or {})

class LocationService:
    """Host client for ``tokuly.geo.v1.LocationService``."""

    SERVICE = "tokuly.geo.v1.LocationService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def report_locations(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.geo.v1.LocationService/ReportLocations``."""
        return self._client.call(self.SERVICE, "ReportLocations", body or {})

    def stop_sharing(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.geo.v1.LocationService/StopSharing``."""
        return self._client.call(self.SERVICE, "StopSharing", body or {})

    def list_friend_locations(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.geo.v1.LocationService/ListFriendLocations``."""
        return self._client.call(self.SERVICE, "ListFriendLocations", body or {})

    def watch_friend_locations(self, body: dict | None = None) -> Iterator[dict]:
        """Server-streaming RPC ``/tokuly.geo.v1.LocationService/WatchFriendLocations`` (incremental)."""
        return self._client.stream(self.SERVICE, "WatchFriendLocations", body or {})

    def get_my_location(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.geo.v1.LocationService/GetMyLocation``."""
        return self._client.call(self.SERVICE, "GetMyLocation", body or {})

    def get_ghost_settings(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.geo.v1.LocationService/GetGhostSettings``."""
        return self._client.call(self.SERVICE, "GetGhostSettings", body or {})

    def set_ghost_mode(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.geo.v1.LocationService/SetGhostMode``."""
        return self._client.call(self.SERVICE, "SetGhostMode", body or {})

    def list_gatherings(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.geo.v1.LocationService/ListGatherings``."""
        return self._client.call(self.SERVICE, "ListGatherings", body or {})

    def create_live_share(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.geo.v1.LocationService/CreateLiveShare``."""
        return self._client.call(self.SERVICE, "CreateLiveShare", body or {})

    def list_live_shares(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.geo.v1.LocationService/ListLiveShares``."""
        return self._client.call(self.SERVICE, "ListLiveShares", body or {})

    def revoke_live_share(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.geo.v1.LocationService/RevokeLiveShare``."""
        return self._client.call(self.SERVICE, "RevokeLiveShare", body or {})

    def get_live_share(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.geo.v1.LocationService/GetLiveShare``."""
        return self._client.call(self.SERVICE, "GetLiveShare", body or {})

    def watch_live_share(self, body: dict | None = None) -> Iterator[dict]:
        """Server-streaming RPC ``/tokuly.geo.v1.LocationService/WatchLiveShare`` (incremental)."""
        return self._client.stream(self.SERVICE, "WatchLiveShare", body or {})

class PlaceService:
    """Host client for ``tokuly.geo.v1.PlaceService``."""

    SERVICE = "tokuly.geo.v1.PlaceService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def list_my_places(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.geo.v1.PlaceService/ListMyPlaces``."""
        return self._client.call(self.SERVICE, "ListMyPlaces", body or {})

    def create_place(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.geo.v1.PlaceService/CreatePlace``."""
        return self._client.call(self.SERVICE, "CreatePlace", body or {})

    def update_place(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.geo.v1.PlaceService/UpdatePlace``."""
        return self._client.call(self.SERVICE, "UpdatePlace", body or {})

    def delete_place(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.geo.v1.PlaceService/DeletePlace``."""
        return self._client.call(self.SERVICE, "DeletePlace", body or {})

    def get_place(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.geo.v1.PlaceService/GetPlace``."""
        return self._client.call(self.SERVICE, "GetPlace", body or {})

    def search_places(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.geo.v1.PlaceService/SearchPlaces``."""
        return self._client.call(self.SERVICE, "SearchPlaces", body or {})

    def list_place_suggestions(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.geo.v1.PlaceService/ListPlaceSuggestions``."""
        return self._client.call(self.SERVICE, "ListPlaceSuggestions", body or {})

    def dismiss_place_suggestion(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.geo.v1.PlaceService/DismissPlaceSuggestion``."""
        return self._client.call(self.SERVICE, "DismissPlaceSuggestion", body or {})

    def save_place(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.geo.v1.PlaceService/SavePlace``."""
        return self._client.call(self.SERVICE, "SavePlace", body or {})

    def unsave_place(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.geo.v1.PlaceService/UnsavePlace``."""
        return self._client.call(self.SERVICE, "UnsavePlace", body or {})

    def list_saved_places(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.geo.v1.PlaceService/ListSavedPlaces``."""
        return self._client.call(self.SERVICE, "ListSavedPlaces", body or {})

    def reverse_geocode(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.geo.v1.PlaceService/ReverseGeocode``."""
        return self._client.call(self.SERVICE, "ReverseGeocode", body or {})

    def check_in(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.geo.v1.PlaceService/CheckIn``."""
        return self._client.call(self.SERVICE, "CheckIn", body or {})

class SafetyService:
    """Host client for ``tokuly.geo.v1.SafetyService``."""

    SERVICE = "tokuly.geo.v1.SafetyService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def create_place_alert(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.geo.v1.SafetyService/CreatePlaceAlert``."""
        return self._client.call(self.SERVICE, "CreatePlaceAlert", body or {})

    def respond_place_alert(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.geo.v1.SafetyService/RespondPlaceAlert``."""
        return self._client.call(self.SERVICE, "RespondPlaceAlert", body or {})

    def list_place_alerts(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.geo.v1.SafetyService/ListPlaceAlerts``."""
        return self._client.call(self.SERVICE, "ListPlaceAlerts", body or {})

    def delete_place_alert(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.geo.v1.SafetyService/DeletePlaceAlert``."""
        return self._client.call(self.SERVICE, "DeletePlaceAlert", body or {})

    def trigger_sos(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.geo.v1.SafetyService/TriggerSos``."""
        return self._client.call(self.SERVICE, "TriggerSos", body or {})

    def resolve_sos(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.geo.v1.SafetyService/ResolveSos``."""
        return self._client.call(self.SERVICE, "ResolveSos", body or {})

    def get_active_sos(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.geo.v1.SafetyService/GetActiveSos``."""
        return self._client.call(self.SERVICE, "GetActiveSos", body or {})

class TripService:
    """Host client for ``tokuly.geo.v1.TripService``."""

    SERVICE = "tokuly.geo.v1.TripService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def start_trip(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.geo.v1.TripService/StartTrip``."""
        return self._client.call(self.SERVICE, "StartTrip", body or {})

    def end_trip(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.geo.v1.TripService/EndTrip``."""
        return self._client.call(self.SERVICE, "EndTrip", body or {})

    def get_trip(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.geo.v1.TripService/GetTrip``."""
        return self._client.call(self.SERVICE, "GetTrip", body or {})

    def list_active_trips(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.geo.v1.TripService/ListActiveTrips``."""
        return self._client.call(self.SERVICE, "ListActiveTrips", body or {})

    def get_directions(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.geo.v1.TripService/GetDirections``."""
        return self._client.call(self.SERVICE, "GetDirections", body or {})

class AccountService:
    """Host client for ``tokuly.identity.v1.AccountService``."""

    SERVICE = "tokuly.identity.v1.AccountService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def get_me(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.identity.v1.AccountService/GetMe``."""
        return self._client.call(self.SERVICE, "GetMe", body or {})

    def update_profile(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.identity.v1.AccountService/UpdateProfile``."""
        return self._client.call(self.SERVICE, "UpdateProfile", body or {})

    def set_status(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.identity.v1.AccountService/SetStatus``."""
        return self._client.call(self.SERVICE, "SetStatus", body or {})

    def get_settings(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.identity.v1.AccountService/GetSettings``."""
        return self._client.call(self.SERVICE, "GetSettings", body or {})

    def update_settings(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.identity.v1.AccountService/UpdateSettings``."""
        return self._client.call(self.SERVICE, "UpdateSettings", body or {})

    def set_birthdate(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.identity.v1.AccountService/SetBirthdate``."""
        return self._client.call(self.SERVICE, "SetBirthdate", body or {})

    def change_password(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.identity.v1.AccountService/ChangePassword``."""
        return self._client.call(self.SERVICE, "ChangePassword", body or {})

    def change_email(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.identity.v1.AccountService/ChangeEmail``."""
        return self._client.call(self.SERVICE, "ChangeEmail", body or {})

    def list_sessions(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.identity.v1.AccountService/ListSessions``."""
        return self._client.call(self.SERVICE, "ListSessions", body or {})

    def revoke_session(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.identity.v1.AccountService/RevokeSession``."""
        return self._client.call(self.SERVICE, "RevokeSession", body or {})

    def list_passkeys(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.identity.v1.AccountService/ListPasskeys``."""
        return self._client.call(self.SERVICE, "ListPasskeys", body or {})

    def delete_passkey(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.identity.v1.AccountService/DeletePasskey``."""
        return self._client.call(self.SERVICE, "DeletePasskey", body or {})

    def begin_totp_setup(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.identity.v1.AccountService/BeginTotpSetup``."""
        return self._client.call(self.SERVICE, "BeginTotpSetup", body or {})

    def enable_totp(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.identity.v1.AccountService/EnableTotp``."""
        return self._client.call(self.SERVICE, "EnableTotp", body or {})

    def disable_totp(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.identity.v1.AccountService/DisableTotp``."""
        return self._client.call(self.SERVICE, "DisableTotp", body or {})

    def list_security_events(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.identity.v1.AccountService/ListSecurityEvents``."""
        return self._client.call(self.SERVICE, "ListSecurityEvents", body or {})

    def request_account_deletion(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.identity.v1.AccountService/RequestAccountDeletion``."""
        return self._client.call(self.SERVICE, "RequestAccountDeletion", body or {})

    def cancel_account_deletion(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.identity.v1.AccountService/CancelAccountDeletion``."""
        return self._client.call(self.SERVICE, "CancelAccountDeletion", body or {})

    def request_data_export(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.identity.v1.AccountService/RequestDataExport``."""
        return self._client.call(self.SERVICE, "RequestDataExport", body or {})

    def list_data_exports(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.identity.v1.AccountService/ListDataExports``."""
        return self._client.call(self.SERVICE, "ListDataExports", body or {})

    def list_connections(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.identity.v1.AccountService/ListConnections``."""
        return self._client.call(self.SERVICE, "ListConnections", body or {})

    def begin_connection(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.identity.v1.AccountService/BeginConnection``."""
        return self._client.call(self.SERVICE, "BeginConnection", body or {})

    def finish_connection(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.identity.v1.AccountService/FinishConnection``."""
        return self._client.call(self.SERVICE, "FinishConnection", body or {})

    def delete_connection(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.identity.v1.AccountService/DeleteConnection``."""
        return self._client.call(self.SERVICE, "DeleteConnection", body or {})

    def update_profile_extras(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.identity.v1.AccountService/UpdateProfileExtras``."""
        return self._client.call(self.SERVICE, "UpdateProfileExtras", body or {})

    def pin_song(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.identity.v1.AccountService/PinSong``."""
        return self._client.call(self.SERVICE, "PinSong", body or {})

    def recheck_profile_links(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.identity.v1.AccountService/RecheckProfileLinks``."""
        return self._client.call(self.SERVICE, "RecheckProfileLinks", body or {})

class AuthService:
    """Host client for ``tokuly.identity.v1.AuthService``."""

    SERVICE = "tokuly.identity.v1.AuthService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def sign_up(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.identity.v1.AuthService/SignUp``."""
        return self._client.call(self.SERVICE, "SignUp", body or {})

    def sign_in(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.identity.v1.AuthService/SignIn``."""
        return self._client.call(self.SERVICE, "SignIn", body or {})

    def refresh_token(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.identity.v1.AuthService/RefreshToken``."""
        return self._client.call(self.SERVICE, "RefreshToken", body or {})

    def sign_out(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.identity.v1.AuthService/SignOut``."""
        return self._client.call(self.SERVICE, "SignOut", body or {})

    def check_handle(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.identity.v1.AuthService/CheckHandle``."""
        return self._client.call(self.SERVICE, "CheckHandle", body or {})

    def get_auth_capabilities(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.identity.v1.AuthService/GetAuthCapabilities``."""
        return self._client.call(self.SERVICE, "GetAuthCapabilities", body or {})

    def begin_passkey_registration(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.identity.v1.AuthService/BeginPasskeyRegistration``."""
        return self._client.call(self.SERVICE, "BeginPasskeyRegistration", body or {})

    def finish_passkey_registration(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.identity.v1.AuthService/FinishPasskeyRegistration``."""
        return self._client.call(self.SERVICE, "FinishPasskeyRegistration", body or {})

    def begin_passkey_sign_in(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.identity.v1.AuthService/BeginPasskeySignIn``."""
        return self._client.call(self.SERVICE, "BeginPasskeySignIn", body or {})

    def finish_passkey_sign_in(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.identity.v1.AuthService/FinishPasskeySignIn``."""
        return self._client.call(self.SERVICE, "FinishPasskeySignIn", body or {})

    def request_email_verification(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.identity.v1.AuthService/RequestEmailVerification``."""
        return self._client.call(self.SERVICE, "RequestEmailVerification", body or {})

    def verify_email(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.identity.v1.AuthService/VerifyEmail``."""
        return self._client.call(self.SERVICE, "VerifyEmail", body or {})

    def request_password_reset(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.identity.v1.AuthService/RequestPasswordReset``."""
        return self._client.call(self.SERVICE, "RequestPasswordReset", body or {})

    def reset_password(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.identity.v1.AuthService/ResetPassword``."""
        return self._client.call(self.SERVICE, "ResetPassword", body or {})

    def start_device_login(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.identity.v1.AuthService/StartDeviceLogin``."""
        return self._client.call(self.SERVICE, "StartDeviceLogin", body or {})

    def poll_device_login(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.identity.v1.AuthService/PollDeviceLogin``."""
        return self._client.call(self.SERVICE, "PollDeviceLogin", body or {})

    def get_device_login(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.identity.v1.AuthService/GetDeviceLogin``."""
        return self._client.call(self.SERVICE, "GetDeviceLogin", body or {})

    def approve_device_login(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.identity.v1.AuthService/ApproveDeviceLogin``."""
        return self._client.call(self.SERVICE, "ApproveDeviceLogin", body or {})

    def list_device_accounts(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.identity.v1.AuthService/ListDeviceAccounts``."""
        return self._client.call(self.SERVICE, "ListDeviceAccounts", body or {})

    def switch_account(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.identity.v1.AuthService/SwitchAccount``."""
        return self._client.call(self.SERVICE, "SwitchAccount", body or {})

    def remove_device_account(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.identity.v1.AuthService/RemoveDeviceAccount``."""
        return self._client.call(self.SERVICE, "RemoveDeviceAccount", body or {})

    def create_web_handoff(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.identity.v1.AuthService/CreateWebHandoff``."""
        return self._client.call(self.SERVICE, "CreateWebHandoff", body or {})

class ProfileService:
    """Host client for ``tokuly.identity.v1.ProfileService``."""

    SERVICE = "tokuly.identity.v1.ProfileService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def get_profile(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.identity.v1.ProfileService/GetProfile``."""
        return self._client.call(self.SERVICE, "GetProfile", body or {})

    def batch_get_users(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.identity.v1.ProfileService/BatchGetUsers``."""
        return self._client.call(self.SERVICE, "BatchGetUsers", body or {})

    def search_users(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.identity.v1.ProfileService/SearchUsers``."""
        return self._client.call(self.SERVICE, "SearchUsers", body or {})

    def record_profile_view(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.identity.v1.ProfileService/RecordProfileView``."""
        return self._client.call(self.SERVICE, "RecordProfileView", body or {})

    def get_profile_views(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.identity.v1.ProfileService/GetProfileViews``."""
        return self._client.call(self.SERVICE, "GetProfileViews", body or {})

    def list_profile_prompts(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.identity.v1.ProfileService/ListProfilePrompts``."""
        return self._client.call(self.SERVICE, "ListProfilePrompts", body or {})

    def suggest_profile_tags(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.identity.v1.ProfileService/SuggestProfileTags``."""
        return self._client.call(self.SERVICE, "SuggestProfileTags", body or {})

class ClipService:
    """Host client for ``tokuly.live.v1.ClipService``."""

    SERVICE = "tokuly.live.v1.ClipService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def create_clip(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.live.v1.ClipService/CreateClip``."""
        return self._client.call(self.SERVICE, "CreateClip", body or {})

    def get_clip(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.live.v1.ClipService/GetClip``."""
        return self._client.call(self.SERVICE, "GetClip", body or {})

    def update_clip(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.live.v1.ClipService/UpdateClip``."""
        return self._client.call(self.SERVICE, "UpdateClip", body or {})

    def delete_clip(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.live.v1.ClipService/DeleteClip``."""
        return self._client.call(self.SERVICE, "DeleteClip", body or {})

    def list_clips(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.live.v1.ClipService/ListClips``."""
        return self._client.call(self.SERVICE, "ListClips", body or {})

class LiveAnalyticsService:
    """Host client for ``tokuly.live.v1.LiveAnalyticsService``."""

    SERVICE = "tokuly.live.v1.LiveAnalyticsService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def get_realtime_stats(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.live.v1.LiveAnalyticsService/GetRealtimeStats``."""
        return self._client.call(self.SERVICE, "GetRealtimeStats", body or {})

    def get_stream_analytics(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.live.v1.LiveAnalyticsService/GetStreamAnalytics``."""
        return self._client.call(self.SERVICE, "GetStreamAnalytics", body or {})

    def list_stream_reports(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.live.v1.LiveAnalyticsService/ListStreamReports``."""
        return self._client.call(self.SERVICE, "ListStreamReports", body or {})

class LiveChatService:
    """Host client for ``tokuly.live.v1.LiveChatService``."""

    SERVICE = "tokuly.live.v1.LiveChatService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def send_chat_message(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.live.v1.LiveChatService/SendChatMessage``."""
        return self._client.call(self.SERVICE, "SendChatMessage", body or {})

    def list_chat_messages(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.live.v1.LiveChatService/ListChatMessages``."""
        return self._client.call(self.SERVICE, "ListChatMessages", body or {})

    def list_chat_replay(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.live.v1.LiveChatService/ListChatReplay``."""
        return self._client.call(self.SERVICE, "ListChatReplay", body or {})

    def delete_chat_message(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.live.v1.LiveChatService/DeleteChatMessage``."""
        return self._client.call(self.SERVICE, "DeleteChatMessage", body or {})

    def pin_chat_message(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.live.v1.LiveChatService/PinChatMessage``."""
        return self._client.call(self.SERVICE, "PinChatMessage", body or {})

    def unpin_chat_message(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.live.v1.LiveChatService/UnpinChatMessage``."""
        return self._client.call(self.SERVICE, "UnpinChatMessage", body or {})

    def update_chat_settings(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.live.v1.LiveChatService/UpdateChatSettings``."""
        return self._client.call(self.SERVICE, "UpdateChatSettings", body or {})

    def get_banned_words(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.live.v1.LiveChatService/GetBannedWords``."""
        return self._client.call(self.SERVICE, "GetBannedWords", body or {})

    def set_banned_words(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.live.v1.LiveChatService/SetBannedWords``."""
        return self._client.call(self.SERVICE, "SetBannedWords", body or {})

    def restrict_chat_user(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.live.v1.LiveChatService/RestrictChatUser``."""
        return self._client.call(self.SERVICE, "RestrictChatUser", body or {})

    def unrestrict_chat_user(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.live.v1.LiveChatService/UnrestrictChatUser``."""
        return self._client.call(self.SERVICE, "UnrestrictChatUser", body or {})

    def list_chat_restrictions(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.live.v1.LiveChatService/ListChatRestrictions``."""
        return self._client.call(self.SERVICE, "ListChatRestrictions", body or {})

    def add_moderator(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.live.v1.LiveChatService/AddModerator``."""
        return self._client.call(self.SERVICE, "AddModerator", body or {})

    def remove_moderator(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.live.v1.LiveChatService/RemoveModerator``."""
        return self._client.call(self.SERVICE, "RemoveModerator", body or {})

    def list_moderators(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.live.v1.LiveChatService/ListModerators``."""
        return self._client.call(self.SERVICE, "ListModerators", body or {})

class LiveGiftService:
    """Host client for ``tokuly.live.v1.LiveGiftService``."""

    SERVICE = "tokuly.live.v1.LiveGiftService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def get_gift_tiers(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.live.v1.LiveGiftService/GetGiftTiers``."""
        return self._client.call(self.SERVICE, "GetGiftTiers", body or {})

    def send_gift(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.live.v1.LiveGiftService/SendGift``."""
        return self._client.call(self.SERVICE, "SendGift", body or {})

    def list_sent_gifts(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.live.v1.LiveGiftService/ListSentGifts``."""
        return self._client.call(self.SERVICE, "ListSentGifts", body or {})

    def list_received_gifts(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.live.v1.LiveGiftService/ListReceivedGifts``."""
        return self._client.call(self.SERVICE, "ListReceivedGifts", body or {})

    def list_top_supporters(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.live.v1.LiveGiftService/ListTopSupporters``."""
        return self._client.call(self.SERVICE, "ListTopSupporters", body or {})

class LivePollService:
    """Host client for ``tokuly.live.v1.LivePollService``."""

    SERVICE = "tokuly.live.v1.LivePollService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def create_poll(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.live.v1.LivePollService/CreatePoll``."""
        return self._client.call(self.SERVICE, "CreatePoll", body or {})

    def vote_poll(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.live.v1.LivePollService/VotePoll``."""
        return self._client.call(self.SERVICE, "VotePoll", body or {})

    def end_poll(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.live.v1.LivePollService/EndPoll``."""
        return self._client.call(self.SERVICE, "EndPoll", body or {})

    def list_polls(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.live.v1.LivePollService/ListPolls``."""
        return self._client.call(self.SERVICE, "ListPolls", body or {})

class LiveStreamService:
    """Host client for ``tokuly.live.v1.LiveStreamService``."""

    SERVICE = "tokuly.live.v1.LiveStreamService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def create_stream(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.live.v1.LiveStreamService/CreateStream``."""
        return self._client.call(self.SERVICE, "CreateStream", body or {})

    def update_stream(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.live.v1.LiveStreamService/UpdateStream``."""
        return self._client.call(self.SERVICE, "UpdateStream", body or {})

    def delete_stream(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.live.v1.LiveStreamService/DeleteStream``."""
        return self._client.call(self.SERVICE, "DeleteStream", body or {})

    def get_stream(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.live.v1.LiveStreamService/GetStream``."""
        return self._client.call(self.SERVICE, "GetStream", body or {})

    def list_channel_streams(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.live.v1.LiveStreamService/ListChannelStreams``."""
        return self._client.call(self.SERVICE, "ListChannelStreams", body or {})

    def list_live_streams(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.live.v1.LiveStreamService/ListLiveStreams``."""
        return self._client.call(self.SERVICE, "ListLiveStreams", body or {})

    def list_upcoming_streams(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.live.v1.LiveStreamService/ListUpcomingStreams``."""
        return self._client.call(self.SERVICE, "ListUpcomingStreams", body or {})

    def list_subscribed_streams(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.live.v1.LiveStreamService/ListSubscribedStreams``."""
        return self._client.call(self.SERVICE, "ListSubscribedStreams", body or {})

    def list_friend_streams(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.live.v1.LiveStreamService/ListFriendStreams``."""
        return self._client.call(self.SERVICE, "ListFriendStreams", body or {})

    def get_ingest_info(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.live.v1.LiveStreamService/GetIngestInfo``."""
        return self._client.call(self.SERVICE, "GetIngestInfo", body or {})

    def rotate_stream_key(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.live.v1.LiveStreamService/RotateStreamKey``."""
        return self._client.call(self.SERVICE, "RotateStreamKey", body or {})

    def start_stream(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.live.v1.LiveStreamService/StartStream``."""
        return self._client.call(self.SERVICE, "StartStream", body or {})

    def end_stream(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.live.v1.LiveStreamService/EndStream``."""
        return self._client.call(self.SERVICE, "EndStream", body or {})

    def set_reminder(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.live.v1.LiveStreamService/SetReminder``."""
        return self._client.call(self.SERVICE, "SetReminder", body or {})

    def report_watching(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.live.v1.LiveStreamService/ReportWatching``."""
        return self._client.call(self.SERVICE, "ReportWatching", body or {})

    def list_viewers(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.live.v1.LiveStreamService/ListViewers``."""
        return self._client.call(self.SERVICE, "ListViewers", body or {})

    def raid_stream(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.live.v1.LiveStreamService/RaidStream``."""
        return self._client.call(self.SERVICE, "RaidStream", body or {})

    def get_raid_settings(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.live.v1.LiveStreamService/GetRaidSettings``."""
        return self._client.call(self.SERVICE, "GetRaidSettings", body or {})

    def set_raid_settings(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.live.v1.LiveStreamService/SetRaidSettings``."""
        return self._client.call(self.SERVICE, "SetRaidSettings", body or {})

class OverlayService:
    """Host client for ``tokuly.live.v1.OverlayService``."""

    SERVICE = "tokuly.live.v1.OverlayService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def list_overlay_presets(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.live.v1.OverlayService/ListOverlayPresets``."""
        return self._client.call(self.SERVICE, "ListOverlayPresets", body or {})

    def list_overlays(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.live.v1.OverlayService/ListOverlays``."""
        return self._client.call(self.SERVICE, "ListOverlays", body or {})

    def create_overlay(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.live.v1.OverlayService/CreateOverlay``."""
        return self._client.call(self.SERVICE, "CreateOverlay", body or {})

    def update_overlay(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.live.v1.OverlayService/UpdateOverlay``."""
        return self._client.call(self.SERVICE, "UpdateOverlay", body or {})

    def delete_overlay(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.live.v1.OverlayService/DeleteOverlay``."""
        return self._client.call(self.SERVICE, "DeleteOverlay", body or {})

    def rotate_overlay_token(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.live.v1.OverlayService/RotateOverlayToken``."""
        return self._client.call(self.SERVICE, "RotateOverlayToken", body or {})

    def get_overlay(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.live.v1.OverlayService/GetOverlay``."""
        return self._client.call(self.SERVICE, "GetOverlay", body or {})

    def send_test_alert(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.live.v1.OverlayService/SendTestAlert``."""
        return self._client.call(self.SERVICE, "SendTestAlert", body or {})

class MediaService:
    """Host client for ``tokuly.media.v1.MediaService``."""

    SERVICE = "tokuly.media.v1.MediaService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def create_upload(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.media.v1.MediaService/CreateUpload``."""
        return self._client.call(self.SERVICE, "CreateUpload", body or {})

    def get_upload_parts(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.media.v1.MediaService/GetUploadParts``."""
        return self._client.call(self.SERVICE, "GetUploadParts", body or {})

    def complete_upload(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.media.v1.MediaService/CompleteUpload``."""
        return self._client.call(self.SERVICE, "CompleteUpload", body or {})

    def abort_upload(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.media.v1.MediaService/AbortUpload``."""
        return self._client.call(self.SERVICE, "AbortUpload", body or {})

    def get_asset(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.media.v1.MediaService/GetAsset``."""
        return self._client.call(self.SERVICE, "GetAsset", body or {})

    def batch_get_assets(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.media.v1.MediaService/BatchGetAssets``."""
        return self._client.call(self.SERVICE, "BatchGetAssets", body or {})

    def watch_asset(self, body: dict | None = None) -> Iterator[dict]:
        """Server-streaming RPC ``/tokuly.media.v1.MediaService/WatchAsset`` (incremental)."""
        return self._client.stream(self.SERVICE, "WatchAsset", body or {})

    def delete_asset(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.media.v1.MediaService/DeleteAsset``."""
        return self._client.call(self.SERVICE, "DeleteAsset", body or {})

    def get_link_preview(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.media.v1.MediaService/GetLinkPreview``."""
        return self._client.call(self.SERVICE, "GetLinkPreview", body or {})

class MomentAdminService:
    """Host client for ``tokuly.moments.v1.MomentAdminService``."""

    SERVICE = "tokuly.moments.v1.MomentAdminService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def list_prompt_regions(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.moments.v1.MomentAdminService/ListPromptRegions``."""
        return self._client.call(self.SERVICE, "ListPromptRegions", body or {})

    def send_prompt_now(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.moments.v1.MomentAdminService/SendPromptNow``."""
        return self._client.call(self.SERVICE, "SendPromptNow", body or {})

class MomentReactionService:
    """Host client for ``tokuly.moments.v1.MomentReactionService``."""

    SERVICE = "tokuly.moments.v1.MomentReactionService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def react(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.moments.v1.MomentReactionService/React``."""
        return self._client.call(self.SERVICE, "React", body or {})

    def remove_reaction(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.moments.v1.MomentReactionService/RemoveReaction``."""
        return self._client.call(self.SERVICE, "RemoveReaction", body or {})

    def list_reactions(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.moments.v1.MomentReactionService/ListReactions``."""
        return self._client.call(self.SERVICE, "ListReactions", body or {})

    def list_realmojis(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.moments.v1.MomentReactionService/ListRealmojis``."""
        return self._client.call(self.SERVICE, "ListRealmojis", body or {})

    def set_realmoji(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.moments.v1.MomentReactionService/SetRealmoji``."""
        return self._client.call(self.SERVICE, "SetRealmoji", body or {})

    def delete_realmoji(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.moments.v1.MomentReactionService/DeleteRealmoji``."""
        return self._client.call(self.SERVICE, "DeleteRealmoji", body or {})

class MomentService:
    """Host client for ``tokuly.moments.v1.MomentService``."""

    SERVICE = "tokuly.moments.v1.MomentService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def get_today(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.moments.v1.MomentService/GetToday``."""
        return self._client.call(self.SERVICE, "GetToday", body or {})

    def post_moment(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.moments.v1.MomentService/PostMoment``."""
        return self._client.call(self.SERVICE, "PostMoment", body or {})

    def delete_moment(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.moments.v1.MomentService/DeleteMoment``."""
        return self._client.call(self.SERVICE, "DeleteMoment", body or {})

    def get_moment(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.moments.v1.MomentService/GetMoment``."""
        return self._client.call(self.SERVICE, "GetMoment", body or {})

    def list_friend_moments(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.moments.v1.MomentService/ListFriendMoments``."""
        return self._client.call(self.SERVICE, "ListFriendMoments", body or {})

    def list_map_moments(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.moments.v1.MomentService/ListMapMoments``."""
        return self._client.call(self.SERVICE, "ListMapMoments", body or {})

    def get_calendar(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.moments.v1.MomentService/GetCalendar``."""
        return self._client.call(self.SERVICE, "GetCalendar", body or {})

    def get_moment_settings(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.moments.v1.MomentService/GetMomentSettings``."""
        return self._client.call(self.SERVICE, "GetMomentSettings", body or {})

    def update_moment_settings(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.moments.v1.MomentService/UpdateMomentSettings``."""
        return self._client.call(self.SERVICE, "UpdateMomentSettings", body or {})

class AntennaService:
    """Host client for ``tokuly.notes.v1.AntennaService``."""

    SERVICE = "tokuly.notes.v1.AntennaService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def create_antenna(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.AntennaService/CreateAntenna``."""
        return self._client.call(self.SERVICE, "CreateAntenna", body or {})

    def update_antenna(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.AntennaService/UpdateAntenna``."""
        return self._client.call(self.SERVICE, "UpdateAntenna", body or {})

    def delete_antenna(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.AntennaService/DeleteAntenna``."""
        return self._client.call(self.SERVICE, "DeleteAntenna", body or {})

    def get_antenna(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.AntennaService/GetAntenna``."""
        return self._client.call(self.SERVICE, "GetAntenna", body or {})

    def list_antennas(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.AntennaService/ListAntennas``."""
        return self._client.call(self.SERVICE, "ListAntennas", body or {})

    def get_antenna_timeline(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.AntennaService/GetAntennaTimeline``."""
        return self._client.call(self.SERVICE, "GetAntennaTimeline", body or {})

class tokuly_notes_v1_ClipService:
    """Host client for ``tokuly.notes.v1.ClipService``."""

    SERVICE = "tokuly.notes.v1.ClipService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def create_clip(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.ClipService/CreateClip``."""
        return self._client.call(self.SERVICE, "CreateClip", body or {})

    def update_clip(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.ClipService/UpdateClip``."""
        return self._client.call(self.SERVICE, "UpdateClip", body or {})

    def delete_clip(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.ClipService/DeleteClip``."""
        return self._client.call(self.SERVICE, "DeleteClip", body or {})

    def get_clip(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.ClipService/GetClip``."""
        return self._client.call(self.SERVICE, "GetClip", body or {})

    def list_clips(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.ClipService/ListClips``."""
        return self._client.call(self.SERVICE, "ListClips", body or {})

    def add_note_to_clip(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.ClipService/AddNoteToClip``."""
        return self._client.call(self.SERVICE, "AddNoteToClip", body or {})

    def remove_note_from_clip(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.ClipService/RemoveNoteFromClip``."""
        return self._client.call(self.SERVICE, "RemoveNoteFromClip", body or {})

    def get_clip_notes(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.ClipService/GetClipNotes``."""
        return self._client.call(self.SERVICE, "GetClipNotes", body or {})

    def list_note_clips(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.ClipService/ListNoteClips``."""
        return self._client.call(self.SERVICE, "ListNoteClips", body or {})

class NoteChannelService:
    """Host client for ``tokuly.notes.v1.NoteChannelService``."""

    SERVICE = "tokuly.notes.v1.NoteChannelService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def create_channel(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.NoteChannelService/CreateChannel``."""
        return self._client.call(self.SERVICE, "CreateChannel", body or {})

    def update_channel(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.NoteChannelService/UpdateChannel``."""
        return self._client.call(self.SERVICE, "UpdateChannel", body or {})

    def archive_channel(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.NoteChannelService/ArchiveChannel``."""
        return self._client.call(self.SERVICE, "ArchiveChannel", body or {})

    def get_channel(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.NoteChannelService/GetChannel``."""
        return self._client.call(self.SERVICE, "GetChannel", body or {})

    def list_channels(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.NoteChannelService/ListChannels``."""
        return self._client.call(self.SERVICE, "ListChannels", body or {})

    def follow_channel(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.NoteChannelService/FollowChannel``."""
        return self._client.call(self.SERVICE, "FollowChannel", body or {})

    def unfollow_channel(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.NoteChannelService/UnfollowChannel``."""
        return self._client.call(self.SERVICE, "UnfollowChannel", body or {})

    def add_channel_moderator(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.NoteChannelService/AddChannelModerator``."""
        return self._client.call(self.SERVICE, "AddChannelModerator", body or {})

    def remove_channel_moderator(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.NoteChannelService/RemoveChannelModerator``."""
        return self._client.call(self.SERVICE, "RemoveChannelModerator", body or {})

    def list_channel_moderators(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.NoteChannelService/ListChannelModerators``."""
        return self._client.call(self.SERVICE, "ListChannelModerators", body or {})

    def pin_channel_note(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.NoteChannelService/PinChannelNote``."""
        return self._client.call(self.SERVICE, "PinChannelNote", body or {})

    def unpin_channel_note(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.NoteChannelService/UnpinChannelNote``."""
        return self._client.call(self.SERVICE, "UnpinChannelNote", body or {})

    def remove_channel_note(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.NoteChannelService/RemoveChannelNote``."""
        return self._client.call(self.SERVICE, "RemoveChannelNote", body or {})

    def get_channel_timeline(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.NoteChannelService/GetChannelTimeline``."""
        return self._client.call(self.SERVICE, "GetChannelTimeline", body or {})

class NoteDraftService:
    """Host client for ``tokuly.notes.v1.NoteDraftService``."""

    SERVICE = "tokuly.notes.v1.NoteDraftService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def save_draft(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.NoteDraftService/SaveDraft``."""
        return self._client.call(self.SERVICE, "SaveDraft", body or {})

    def get_draft(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.NoteDraftService/GetDraft``."""
        return self._client.call(self.SERVICE, "GetDraft", body or {})

    def list_drafts(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.NoteDraftService/ListDrafts``."""
        return self._client.call(self.SERVICE, "ListDrafts", body or {})

    def delete_draft(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.NoteDraftService/DeleteDraft``."""
        return self._client.call(self.SERVICE, "DeleteDraft", body or {})

    def publish_draft(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.NoteDraftService/PublishDraft``."""
        return self._client.call(self.SERVICE, "PublishDraft", body or {})

class NoteListService:
    """Host client for ``tokuly.notes.v1.NoteListService``."""

    SERVICE = "tokuly.notes.v1.NoteListService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def create_list(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.NoteListService/CreateList``."""
        return self._client.call(self.SERVICE, "CreateList", body or {})

    def update_list(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.NoteListService/UpdateList``."""
        return self._client.call(self.SERVICE, "UpdateList", body or {})

    def delete_list(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.NoteListService/DeleteList``."""
        return self._client.call(self.SERVICE, "DeleteList", body or {})

    def get_list(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.NoteListService/GetList``."""
        return self._client.call(self.SERVICE, "GetList", body or {})

    def list_lists(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.NoteListService/ListLists``."""
        return self._client.call(self.SERVICE, "ListLists", body or {})

    def list_followed_lists(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.NoteListService/ListFollowedLists``."""
        return self._client.call(self.SERVICE, "ListFollowedLists", body or {})

    def list_lists_containing_me(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.NoteListService/ListListsContainingMe``."""
        return self._client.call(self.SERVICE, "ListListsContainingMe", body or {})

    def add_list_members(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.NoteListService/AddListMembers``."""
        return self._client.call(self.SERVICE, "AddListMembers", body or {})

    def remove_list_members(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.NoteListService/RemoveListMembers``."""
        return self._client.call(self.SERVICE, "RemoveListMembers", body or {})

    def list_list_members(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.NoteListService/ListListMembers``."""
        return self._client.call(self.SERVICE, "ListListMembers", body or {})

    def leave_list(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.NoteListService/LeaveList``."""
        return self._client.call(self.SERVICE, "LeaveList", body or {})

    def follow_list(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.NoteListService/FollowList``."""
        return self._client.call(self.SERVICE, "FollowList", body or {})

    def unfollow_list(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.NoteListService/UnfollowList``."""
        return self._client.call(self.SERVICE, "UnfollowList", body or {})

    def get_list_timeline(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.NoteListService/GetListTimeline``."""
        return self._client.call(self.SERVICE, "GetListTimeline", body or {})

class NoteMuteService:
    """Host client for ``tokuly.notes.v1.NoteMuteService``."""

    SERVICE = "tokuly.notes.v1.NoteMuteService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def get_mute_settings(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.NoteMuteService/GetMuteSettings``."""
        return self._client.call(self.SERVICE, "GetMuteSettings", body or {})

    def update_muted_words(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.NoteMuteService/UpdateMutedWords``."""
        return self._client.call(self.SERVICE, "UpdateMutedWords", body or {})

    def mute_thread(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.NoteMuteService/MuteThread``."""
        return self._client.call(self.SERVICE, "MuteThread", body or {})

    def unmute_thread(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.NoteMuteService/UnmuteThread``."""
        return self._client.call(self.SERVICE, "UnmuteThread", body or {})

    def hide_renotes_from(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.NoteMuteService/HideRenotesFrom``."""
        return self._client.call(self.SERVICE, "HideRenotesFrom", body or {})

    def show_renotes_from(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.NoteMuteService/ShowRenotesFrom``."""
        return self._client.call(self.SERVICE, "ShowRenotesFrom", body or {})

class NoteService:
    """Host client for ``tokuly.notes.v1.NoteService``."""

    SERVICE = "tokuly.notes.v1.NoteService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def get_note_rules(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.NoteService/GetNoteRules``."""
        return self._client.call(self.SERVICE, "GetNoteRules", body or {})

    def agree_to_note_rules(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.NoteService/AgreeToNoteRules``."""
        return self._client.call(self.SERVICE, "AgreeToNoteRules", body or {})

    def create_note(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.NoteService/CreateNote``."""
        return self._client.call(self.SERVICE, "CreateNote", body or {})

    def delete_note(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.NoteService/DeleteNote``."""
        return self._client.call(self.SERVICE, "DeleteNote", body or {})

    def set_note_visibility(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.NoteService/SetNoteVisibility``."""
        return self._client.call(self.SERVICE, "SetNoteVisibility", body or {})

    def pin_note(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.NoteService/PinNote``."""
        return self._client.call(self.SERVICE, "PinNote", body or {})

    def unpin_note(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.NoteService/UnpinNote``."""
        return self._client.call(self.SERVICE, "UnpinNote", body or {})

    def edit_note(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.NoteService/EditNote``."""
        return self._client.call(self.SERVICE, "EditNote", body or {})

    def list_note_edits(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.NoteService/ListNoteEdits``."""
        return self._client.call(self.SERVICE, "ListNoteEdits", body or {})

    def redraft_note(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.NoteService/RedraftNote``."""
        return self._client.call(self.SERVICE, "RedraftNote", body or {})

    def vote_poll(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.NoteService/VotePoll``."""
        return self._client.call(self.SERVICE, "VotePoll", body or {})

    def get_note_analytics(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.NoteService/GetNoteAnalytics``."""
        return self._client.call(self.SERVICE, "GetNoteAnalytics", body or {})

    def get_note(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.NoteService/GetNote``."""
        return self._client.call(self.SERVICE, "GetNote", body or {})

    def batch_get_notes(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.NoteService/BatchGetNotes``."""
        return self._client.call(self.SERVICE, "BatchGetNotes", body or {})

    def get_note_thread(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.NoteService/GetNoteThread``."""
        return self._client.call(self.SERVICE, "GetNoteThread", body or {})

    def list_note_quotes(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.NoteService/ListNoteQuotes``."""
        return self._client.call(self.SERVICE, "ListNoteQuotes", body or {})

    def record_note_views(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.NoteService/RecordNoteViews``."""
        return self._client.call(self.SERVICE, "RecordNoteViews", body or {})

    def like_note(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.NoteService/LikeNote``."""
        return self._client.call(self.SERVICE, "LikeNote", body or {})

    def unlike_note(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.NoteService/UnlikeNote``."""
        return self._client.call(self.SERVICE, "UnlikeNote", body or {})

    def renote_note(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.NoteService/RenoteNote``."""
        return self._client.call(self.SERVICE, "RenoteNote", body or {})

    def undo_renote(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.NoteService/UndoRenote``."""
        return self._client.call(self.SERVICE, "UndoRenote", body or {})

    def list_note_likers(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.NoteService/ListNoteLikers``."""
        return self._client.call(self.SERVICE, "ListNoteLikers", body or {})

    def list_note_renoters(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.NoteService/ListNoteRenoters``."""
        return self._client.call(self.SERVICE, "ListNoteRenoters", body or {})

    def get_home_timeline(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.NoteService/GetHomeTimeline``."""
        return self._client.call(self.SERVICE, "GetHomeTimeline", body or {})

    def get_following_timeline(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.NoteService/GetFollowingTimeline``."""
        return self._client.call(self.SERVICE, "GetFollowingTimeline", body or {})

    def get_global_timeline(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.NoteService/GetGlobalTimeline``."""
        return self._client.call(self.SERVICE, "GetGlobalTimeline", body or {})

    def get_user_timeline(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.NoteService/GetUserTimeline``."""
        return self._client.call(self.SERVICE, "GetUserTimeline", body or {})

    def get_hashtag_timeline(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.NoteService/GetHashtagTimeline``."""
        return self._client.call(self.SERVICE, "GetHashtagTimeline", body or {})

    def get_mentions_timeline(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.NoteService/GetMentionsTimeline``."""
        return self._client.call(self.SERVICE, "GetMentionsTimeline", body or {})

    def list_trending_hashtags(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.NoteService/ListTrendingHashtags``."""
        return self._client.call(self.SERVICE, "ListTrendingHashtags", body or {})

    def list_trending_notes(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.NoteService/ListTrendingNotes``."""
        return self._client.call(self.SERVICE, "ListTrendingNotes", body or {})

    def search_hashtags(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.NoteService/SearchHashtags``."""
        return self._client.call(self.SERVICE, "SearchHashtags", body or {})

class StoryService:
    """Host client for ``tokuly.notes.v1.StoryService``."""

    SERVICE = "tokuly.notes.v1.StoryService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def create_story(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.StoryService/CreateStory``."""
        return self._client.call(self.SERVICE, "CreateStory", body or {})

    def delete_story(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.StoryService/DeleteStory``."""
        return self._client.call(self.SERVICE, "DeleteStory", body or {})

    def get_story(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.StoryService/GetStory``."""
        return self._client.call(self.SERVICE, "GetStory", body or {})

    def get_story_tray(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.StoryService/GetStoryTray``."""
        return self._client.call(self.SERVICE, "GetStoryTray", body or {})

    def list_user_stories(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.StoryService/ListUserStories``."""
        return self._client.call(self.SERVICE, "ListUserStories", body or {})

    def mark_story_viewed(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.StoryService/MarkStoryViewed``."""
        return self._client.call(self.SERVICE, "MarkStoryViewed", body or {})

    def list_story_viewers(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.StoryService/ListStoryViewers``."""
        return self._client.call(self.SERVICE, "ListStoryViewers", body or {})

    def react_to_story(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.StoryService/ReactToStory``."""
        return self._client.call(self.SERVICE, "ReactToStory", body or {})

    def remove_story_reaction(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.StoryService/RemoveStoryReaction``."""
        return self._client.call(self.SERVICE, "RemoveStoryReaction", body or {})

    def get_story_calendar(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.StoryService/GetStoryCalendar``."""
        return self._client.call(self.SERVICE, "GetStoryCalendar", body or {})

    def list_archived_stories(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.StoryService/ListArchivedStories``."""
        return self._client.call(self.SERVICE, "ListArchivedStories", body or {})

    def create_highlight(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.StoryService/CreateHighlight``."""
        return self._client.call(self.SERVICE, "CreateHighlight", body or {})

    def update_highlight(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.StoryService/UpdateHighlight``."""
        return self._client.call(self.SERVICE, "UpdateHighlight", body or {})

    def delete_highlight(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.StoryService/DeleteHighlight``."""
        return self._client.call(self.SERVICE, "DeleteHighlight", body or {})

    def reorder_highlights(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.StoryService/ReorderHighlights``."""
        return self._client.call(self.SERVICE, "ReorderHighlights", body or {})

    def list_highlights(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.StoryService/ListHighlights``."""
        return self._client.call(self.SERVICE, "ListHighlights", body or {})

    def get_highlight(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notes.v1.StoryService/GetHighlight``."""
        return self._client.call(self.SERVICE, "GetHighlight", body or {})

class InboxService:
    """Host client for ``tokuly.notify.v1.InboxService``."""

    SERVICE = "tokuly.notify.v1.InboxService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def list_notifications(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notify.v1.InboxService/ListNotifications``."""
        return self._client.call(self.SERVICE, "ListNotifications", body or {})

    def get_unread_count(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notify.v1.InboxService/GetUnreadCount``."""
        return self._client.call(self.SERVICE, "GetUnreadCount", body or {})

    def mark_read(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notify.v1.InboxService/MarkRead``."""
        return self._client.call(self.SERVICE, "MarkRead", body or {})

    def delete_notifications(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notify.v1.InboxService/DeleteNotifications``."""
        return self._client.call(self.SERVICE, "DeleteNotifications", body or {})

    def clear_notifications(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notify.v1.InboxService/ClearNotifications``."""
        return self._client.call(self.SERVICE, "ClearNotifications", body or {})

class PreferencesService:
    """Host client for ``tokuly.notify.v1.PreferencesService``."""

    SERVICE = "tokuly.notify.v1.PreferencesService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def get_preferences(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notify.v1.PreferencesService/GetPreferences``."""
        return self._client.call(self.SERVICE, "GetPreferences", body or {})

    def update_preferences(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notify.v1.PreferencesService/UpdatePreferences``."""
        return self._client.call(self.SERVICE, "UpdatePreferences", body or {})

    def pause_push(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notify.v1.PreferencesService/PausePush``."""
        return self._client.call(self.SERVICE, "PausePush", body or {})

    def resume_push(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notify.v1.PreferencesService/ResumePush``."""
        return self._client.call(self.SERVICE, "ResumePush", body or {})

    def mute_user(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notify.v1.PreferencesService/MuteUser``."""
        return self._client.call(self.SERVICE, "MuteUser", body or {})

    def unmute_user(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notify.v1.PreferencesService/UnmuteUser``."""
        return self._client.call(self.SERVICE, "UnmuteUser", body or {})

    def list_muted_users(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notify.v1.PreferencesService/ListMutedUsers``."""
        return self._client.call(self.SERVICE, "ListMutedUsers", body or {})

class PushService:
    """Host client for ``tokuly.notify.v1.PushService``."""

    SERVICE = "tokuly.notify.v1.PushService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def get_push_config(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notify.v1.PushService/GetPushConfig``."""
        return self._client.call(self.SERVICE, "GetPushConfig", body or {})

    def register_device(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notify.v1.PushService/RegisterDevice``."""
        return self._client.call(self.SERVICE, "RegisterDevice", body or {})

    def unregister_device(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notify.v1.PushService/UnregisterDevice``."""
        return self._client.call(self.SERVICE, "UnregisterDevice", body or {})

    def list_devices(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notify.v1.PushService/ListDevices``."""
        return self._client.call(self.SERVICE, "ListDevices", body or {})

    def send_test_push(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.notify.v1.PushService/SendTestPush``."""
        return self._client.call(self.SERVICE, "SendTestPush", body or {})

class AnniversaryService:
    """Host client for ``tokuly.plans.v1.AnniversaryService``."""

    SERVICE = "tokuly.plans.v1.AnniversaryService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def create_countdown(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.plans.v1.AnniversaryService/CreateCountdown``."""
        return self._client.call(self.SERVICE, "CreateCountdown", body or {})

    def update_countdown(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.plans.v1.AnniversaryService/UpdateCountdown``."""
        return self._client.call(self.SERVICE, "UpdateCountdown", body or {})

    def delete_countdown(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.plans.v1.AnniversaryService/DeleteCountdown``."""
        return self._client.call(self.SERVICE, "DeleteCountdown", body or {})

    def get_countdown(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.plans.v1.AnniversaryService/GetCountdown``."""
        return self._client.call(self.SERVICE, "GetCountdown", body or {})

    def list_countdowns(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.plans.v1.AnniversaryService/ListCountdowns``."""
        return self._client.call(self.SERVICE, "ListCountdowns", body or {})

    def start_friendship_counter(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.plans.v1.AnniversaryService/StartFriendshipCounter``."""
        return self._client.call(self.SERVICE, "StartFriendshipCounter", body or {})

    def invite_couple(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.plans.v1.AnniversaryService/InviteCouple``."""
        return self._client.call(self.SERVICE, "InviteCouple", body or {})

    def respond_couple_invite(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.plans.v1.AnniversaryService/RespondCoupleInvite``."""
        return self._client.call(self.SERVICE, "RespondCoupleInvite", body or {})

    def update_anniversary(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.plans.v1.AnniversaryService/UpdateAnniversary``."""
        return self._client.call(self.SERVICE, "UpdateAnniversary", body or {})

    def end_anniversary(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.plans.v1.AnniversaryService/EndAnniversary``."""
        return self._client.call(self.SERVICE, "EndAnniversary", body or {})

    def list_anniversaries(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.plans.v1.AnniversaryService/ListAnniversaries``."""
        return self._client.call(self.SERVICE, "ListAnniversaries", body or {})

    def list_birthdays(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.plans.v1.AnniversaryService/ListBirthdays``."""
        return self._client.call(self.SERVICE, "ListBirthdays", body or {})

    def get_plans_settings(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.plans.v1.AnniversaryService/GetPlansSettings``."""
        return self._client.call(self.SERVICE, "GetPlansSettings", body or {})

    def update_plans_settings(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.plans.v1.AnniversaryService/UpdatePlansSettings``."""
        return self._client.call(self.SERVICE, "UpdatePlansSettings", body or {})

class CalendarService:
    """Host client for ``tokuly.plans.v1.CalendarService``."""

    SERVICE = "tokuly.plans.v1.CalendarService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def get_calendar(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.plans.v1.CalendarService/GetCalendar``."""
        return self._client.call(self.SERVICE, "GetCalendar", body or {})

class FreeService:
    """Host client for ``tokuly.plans.v1.FreeService``."""

    SERVICE = "tokuly.plans.v1.FreeService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def set_free_status(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.plans.v1.FreeService/SetFreeStatus``."""
        return self._client.call(self.SERVICE, "SetFreeStatus", body or {})

    def clear_free_status(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.plans.v1.FreeService/ClearFreeStatus``."""
        return self._client.call(self.SERVICE, "ClearFreeStatus", body or {})

    def get_free_status(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.plans.v1.FreeService/GetFreeStatus``."""
        return self._client.call(self.SERVICE, "GetFreeStatus", body or {})

    def list_free_friends(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.plans.v1.FreeService/ListFreeFriends``."""
        return self._client.call(self.SERVICE, "ListFreeFriends", body or {})

    def answer_free_status(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.plans.v1.FreeService/AnswerFreeStatus``."""
        return self._client.call(self.SERVICE, "AnswerFreeStatus", body or {})

    def list_free_answers(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.plans.v1.FreeService/ListFreeAnswers``."""
        return self._client.call(self.SERVICE, "ListFreeAnswers", body or {})

    def set_free_alert(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.plans.v1.FreeService/SetFreeAlert``."""
        return self._client.call(self.SERVICE, "SetFreeAlert", body or {})

    def list_free_alerts(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.plans.v1.FreeService/ListFreeAlerts``."""
        return self._client.call(self.SERVICE, "ListFreeAlerts", body or {})

class PlanService:
    """Host client for ``tokuly.plans.v1.PlanService``."""

    SERVICE = "tokuly.plans.v1.PlanService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def create_plan(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.plans.v1.PlanService/CreatePlan``."""
        return self._client.call(self.SERVICE, "CreatePlan", body or {})

    def get_plan(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.plans.v1.PlanService/GetPlan``."""
        return self._client.call(self.SERVICE, "GetPlan", body or {})

    def update_plan(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.plans.v1.PlanService/UpdatePlan``."""
        return self._client.call(self.SERVICE, "UpdatePlan", body or {})

    def cancel_plan(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.plans.v1.PlanService/CancelPlan``."""
        return self._client.call(self.SERVICE, "CancelPlan", body or {})

    def list_plans(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.plans.v1.PlanService/ListPlans``."""
        return self._client.call(self.SERVICE, "ListPlans", body or {})

    def invite_to_plan(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.plans.v1.PlanService/InviteToPlan``."""
        return self._client.call(self.SERVICE, "InviteToPlan", body or {})

    def remove_plan_participant(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.plans.v1.PlanService/RemovePlanParticipant``."""
        return self._client.call(self.SERVICE, "RemovePlanParticipant", body or {})

    def leave_plan(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.plans.v1.PlanService/LeavePlan``."""
        return self._client.call(self.SERVICE, "LeavePlan", body or {})

    def set_plan_role(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.plans.v1.PlanService/SetPlanRole``."""
        return self._client.call(self.SERVICE, "SetPlanRole", body or {})

    def respond_to_plan(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.plans.v1.PlanService/RespondToPlan``."""
        return self._client.call(self.SERVICE, "RespondToPlan", body or {})

    def add_checklist_item(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.plans.v1.PlanService/AddChecklistItem``."""
        return self._client.call(self.SERVICE, "AddChecklistItem", body or {})

    def update_checklist_item(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.plans.v1.PlanService/UpdateChecklistItem``."""
        return self._client.call(self.SERVICE, "UpdateChecklistItem", body or {})

    def remove_checklist_item(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.plans.v1.PlanService/RemoveChecklistItem``."""
        return self._client.call(self.SERVICE, "RemoveChecklistItem", body or {})

    def add_expense(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.plans.v1.PlanService/AddExpense``."""
        return self._client.call(self.SERVICE, "AddExpense", body or {})

    def update_expense(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.plans.v1.PlanService/UpdateExpense``."""
        return self._client.call(self.SERVICE, "UpdateExpense", body or {})

    def remove_expense(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.plans.v1.PlanService/RemoveExpense``."""
        return self._client.call(self.SERVICE, "RemoveExpense", body or {})

    def list_expenses(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.plans.v1.PlanService/ListExpenses``."""
        return self._client.call(self.SERVICE, "ListExpenses", body or {})

    def get_split(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.plans.v1.PlanService/GetSplit``."""
        return self._client.call(self.SERVICE, "GetSplit", body or {})

    def settle_transfer(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.plans.v1.PlanService/SettleTransfer``."""
        return self._client.call(self.SERVICE, "SettleTransfer", body or {})

    def remove_settlement(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.plans.v1.PlanService/RemoveSettlement``."""
        return self._client.call(self.SERVICE, "RemoveSettlement", body or {})

class PollService:
    """Host client for ``tokuly.plans.v1.PollService``."""

    SERVICE = "tokuly.plans.v1.PollService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def create_poll(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.plans.v1.PollService/CreatePoll``."""
        return self._client.call(self.SERVICE, "CreatePoll", body or {})

    def get_poll(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.plans.v1.PollService/GetPoll``."""
        return self._client.call(self.SERVICE, "GetPoll", body or {})

    def update_poll(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.plans.v1.PollService/UpdatePoll``."""
        return self._client.call(self.SERVICE, "UpdatePoll", body or {})

    def list_polls(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.plans.v1.PollService/ListPolls``."""
        return self._client.call(self.SERVICE, "ListPolls", body or {})

    def invite_to_poll(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.plans.v1.PollService/InviteToPoll``."""
        return self._client.call(self.SERVICE, "InviteToPoll", body or {})

    def answer_poll(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.plans.v1.PollService/AnswerPoll``."""
        return self._client.call(self.SERVICE, "AnswerPoll", body or {})

    def close_poll(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.plans.v1.PollService/ClosePoll``."""
        return self._client.call(self.SERVICE, "ClosePoll", body or {})

    def reopen_poll(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.plans.v1.PollService/ReopenPoll``."""
        return self._client.call(self.SERVICE, "ReopenPoll", body or {})

    def finalize_poll(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.plans.v1.PollService/FinalizePoll``."""
        return self._client.call(self.SERVICE, "FinalizePoll", body or {})

    def delete_poll(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.plans.v1.PollService/DeletePoll``."""
        return self._client.call(self.SERVICE, "DeletePoll", body or {})

    def leave_poll(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.plans.v1.PollService/LeavePoll``."""
        return self._client.call(self.SERVICE, "LeavePoll", body or {})

    def remove_poll_participant(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.plans.v1.PollService/RemovePollParticipant``."""
        return self._client.call(self.SERVICE, "RemovePollParticipant", body or {})

    def remind_poll_participants(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.plans.v1.PollService/RemindPollParticipants``."""
        return self._client.call(self.SERVICE, "RemindPollParticipants", body or {})

class BadgeService:
    """Host client for ``tokuly.quest.v1.BadgeService``."""

    SERVICE = "tokuly.quest.v1.BadgeService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def list_badge_catalog(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.quest.v1.BadgeService/ListBadgeCatalog``."""
        return self._client.call(self.SERVICE, "ListBadgeCatalog", body or {})

    def get_badge(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.quest.v1.BadgeService/GetBadge``."""
        return self._client.call(self.SERVICE, "GetBadge", body or {})

    def list_user_badges(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.quest.v1.BadgeService/ListUserBadges``."""
        return self._client.call(self.SERVICE, "ListUserBadges", body or {})

    def set_showcase(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.quest.v1.BadgeService/SetShowcase``."""
        return self._client.call(self.SERVICE, "SetShowcase", body or {})

    def set_title(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.quest.v1.BadgeService/SetTitle``."""
        return self._client.call(self.SERVICE, "SetTitle", body or {})

class LeaderboardService:
    """Host client for ``tokuly.quest.v1.LeaderboardService``."""

    SERVICE = "tokuly.quest.v1.LeaderboardService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def list_leaderboards(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.quest.v1.LeaderboardService/ListLeaderboards``."""
        return self._client.call(self.SERVICE, "ListLeaderboards", body or {})

    def get_leaderboard(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.quest.v1.LeaderboardService/GetLeaderboard``."""
        return self._client.call(self.SERVICE, "GetLeaderboard", body or {})

    def get_season(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.quest.v1.LeaderboardService/GetSeason``."""
        return self._client.call(self.SERVICE, "GetSeason", body or {})

    def list_season_results(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.quest.v1.LeaderboardService/ListSeasonResults``."""
        return self._client.call(self.SERVICE, "ListSeasonResults", body or {})

class MissionService:
    """Host client for ``tokuly.quest.v1.MissionService``."""

    SERVICE = "tokuly.quest.v1.MissionService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def list_missions(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.quest.v1.MissionService/ListMissions``."""
        return self._client.call(self.SERVICE, "ListMissions", body or {})

    def claim_mission(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.quest.v1.MissionService/ClaimMission``."""
        return self._client.call(self.SERVICE, "ClaimMission", body or {})

    def reroll_mission(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.quest.v1.MissionService/RerollMission``."""
        return self._client.call(self.SERVICE, "RerollMission", body or {})

class QuestAdminService:
    """Host client for ``tokuly.quest.v1.QuestAdminService``."""

    SERVICE = "tokuly.quest.v1.QuestAdminService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def award_badge(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.quest.v1.QuestAdminService/AwardBadge``."""
        return self._client.call(self.SERVICE, "AwardBadge", body or {})

    def revoke_badge(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.quest.v1.QuestAdminService/RevokeBadge``."""
        return self._client.call(self.SERVICE, "RevokeBadge", body or {})

    def list_badge_actions(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.quest.v1.QuestAdminService/ListBadgeActions``."""
        return self._client.call(self.SERVICE, "ListBadgeActions", body or {})

class QuestService:
    """Host client for ``tokuly.quest.v1.QuestService``."""

    SERVICE = "tokuly.quest.v1.QuestService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def get_progress(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.quest.v1.QuestService/GetProgress``."""
        return self._client.call(self.SERVICE, "GetProgress", body or {})

    def list_xp_history(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.quest.v1.QuestService/ListXpHistory``."""
        return self._client.call(self.SERVICE, "ListXpHistory", body or {})

    def list_earning_rules(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.quest.v1.QuestService/ListEarningRules``."""
        return self._client.call(self.SERVICE, "ListEarningRules", body or {})

    def get_profile(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.quest.v1.QuestService/GetProfile``."""
        return self._client.call(self.SERVICE, "GetProfile", body or {})

    def get_preferences(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.quest.v1.QuestService/GetPreferences``."""
        return self._client.call(self.SERVICE, "GetPreferences", body or {})

    def update_preferences(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.quest.v1.QuestService/UpdatePreferences``."""
        return self._client.call(self.SERVICE, "UpdatePreferences", body or {})

class StreakService:
    """Host client for ``tokuly.quest.v1.StreakService``."""

    SERVICE = "tokuly.quest.v1.StreakService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def list_streaks(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.quest.v1.StreakService/ListStreaks``."""
        return self._client.call(self.SERVICE, "ListStreaks", body or {})

    def get_streak(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.quest.v1.StreakService/GetStreak``."""
        return self._client.call(self.SERVICE, "GetStreak", body or {})

    def restore_streak(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.quest.v1.StreakService/RestoreStreak``."""
        return self._client.call(self.SERVICE, "RestoreStreak", body or {})

class RealtimeService:
    """Host client for ``tokuly.realtime.v1.RealtimeService``."""

    SERVICE = "tokuly.realtime.v1.RealtimeService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def get_endpoints(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.realtime.v1.RealtimeService/GetEndpoints``."""
        return self._client.call(self.SERVICE, "GetEndpoints", body or {})

class AssignmentService:
    """Host client for ``tokuly.school.v1.AssignmentService``."""

    SERVICE = "tokuly.school.v1.AssignmentService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def list_assignments(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.school.v1.AssignmentService/ListAssignments``."""
        return self._client.call(self.SERVICE, "ListAssignments", body or {})

    def create_assignment(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.school.v1.AssignmentService/CreateAssignment``."""
        return self._client.call(self.SERVICE, "CreateAssignment", body or {})

    def update_assignment(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.school.v1.AssignmentService/UpdateAssignment``."""
        return self._client.call(self.SERVICE, "UpdateAssignment", body or {})

    def delete_assignment(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.school.v1.AssignmentService/DeleteAssignment``."""
        return self._client.call(self.SERVICE, "DeleteAssignment", body or {})

class ExamService:
    """Host client for ``tokuly.school.v1.ExamService``."""

    SERVICE = "tokuly.school.v1.ExamService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def list_exams(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.school.v1.ExamService/ListExams``."""
        return self._client.call(self.SERVICE, "ListExams", body or {})

    def get_exam(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.school.v1.ExamService/GetExam``."""
        return self._client.call(self.SERVICE, "GetExam", body or {})

    def create_exam(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.school.v1.ExamService/CreateExam``."""
        return self._client.call(self.SERVICE, "CreateExam", body or {})

    def update_exam(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.school.v1.ExamService/UpdateExam``."""
        return self._client.call(self.SERVICE, "UpdateExam", body or {})

    def delete_exam(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.school.v1.ExamService/DeleteExam``."""
        return self._client.call(self.SERVICE, "DeleteExam", body or {})

    def put_exam_subject(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.school.v1.ExamService/PutExamSubject``."""
        return self._client.call(self.SERVICE, "PutExamSubject", body or {})

    def delete_exam_subject(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.school.v1.ExamService/DeleteExamSubject``."""
        return self._client.call(self.SERVICE, "DeleteExamSubject", body or {})

    def set_exam_result(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.school.v1.ExamService/SetExamResult``."""
        return self._client.call(self.SERVICE, "SetExamResult", body or {})

class SchoolService:
    """Host client for ``tokuly.school.v1.SchoolService``."""

    SERVICE = "tokuly.school.v1.SchoolService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def get_school_settings(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.school.v1.SchoolService/GetSchoolSettings``."""
        return self._client.call(self.SERVICE, "GetSchoolSettings", body or {})

    def update_school_settings(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.school.v1.SchoolService/UpdateSchoolSettings``."""
        return self._client.call(self.SERVICE, "UpdateSchoolSettings", body or {})

class StudyRoomService:
    """Host client for ``tokuly.school.v1.StudyRoomService``."""

    SERVICE = "tokuly.school.v1.StudyRoomService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def create_study_room(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.school.v1.StudyRoomService/CreateStudyRoom``."""
        return self._client.call(self.SERVICE, "CreateStudyRoom", body or {})

    def get_study_room(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.school.v1.StudyRoomService/GetStudyRoom``."""
        return self._client.call(self.SERVICE, "GetStudyRoom", body or {})

    def update_study_room(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.school.v1.StudyRoomService/UpdateStudyRoom``."""
        return self._client.call(self.SERVICE, "UpdateStudyRoom", body or {})

    def close_study_room(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.school.v1.StudyRoomService/CloseStudyRoom``."""
        return self._client.call(self.SERVICE, "CloseStudyRoom", body or {})

    def list_study_rooms(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.school.v1.StudyRoomService/ListStudyRooms``."""
        return self._client.call(self.SERVICE, "ListStudyRooms", body or {})

    def join_study_room(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.school.v1.StudyRoomService/JoinStudyRoom``."""
        return self._client.call(self.SERVICE, "JoinStudyRoom", body or {})

    def leave_study_room(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.school.v1.StudyRoomService/LeaveStudyRoom``."""
        return self._client.call(self.SERVICE, "LeaveStudyRoom", body or {})

    def set_study_room_subject(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.school.v1.StudyRoomService/SetStudyRoomSubject``."""
        return self._client.call(self.SERVICE, "SetStudyRoomSubject", body or {})

    def control_study_room_timer(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.school.v1.StudyRoomService/ControlStudyRoomTimer``."""
        return self._client.call(self.SERVICE, "ControlStudyRoomTimer", body or {})

    def send_study_room_reaction(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.school.v1.StudyRoomService/SendStudyRoomReaction``."""
        return self._client.call(self.SERVICE, "SendStudyRoomReaction", body or {})

    def invite_to_study_room(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.school.v1.StudyRoomService/InviteToStudyRoom``."""
        return self._client.call(self.SERVICE, "InviteToStudyRoom", body or {})

    def uninvite_from_study_room(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.school.v1.StudyRoomService/UninviteFromStudyRoom``."""
        return self._client.call(self.SERVICE, "UninviteFromStudyRoom", body or {})

    def remove_study_room_member(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.school.v1.StudyRoomService/RemoveStudyRoomMember``."""
        return self._client.call(self.SERVICE, "RemoveStudyRoomMember", body or {})

class StudyService:
    """Host client for ``tokuly.school.v1.StudyService``."""

    SERVICE = "tokuly.school.v1.StudyService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def start_study_session(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.school.v1.StudyService/StartStudySession``."""
        return self._client.call(self.SERVICE, "StartStudySession", body or {})

    def pause_study_session(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.school.v1.StudyService/PauseStudySession``."""
        return self._client.call(self.SERVICE, "PauseStudySession", body or {})

    def resume_study_session(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.school.v1.StudyService/ResumeStudySession``."""
        return self._client.call(self.SERVICE, "ResumeStudySession", body or {})

    def stop_study_session(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.school.v1.StudyService/StopStudySession``."""
        return self._client.call(self.SERVICE, "StopStudySession", body or {})

    def heartbeat_study_session(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.school.v1.StudyService/HeartbeatStudySession``."""
        return self._client.call(self.SERVICE, "HeartbeatStudySession", body or {})

    def skip_study_phase(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.school.v1.StudyService/SkipStudyPhase``."""
        return self._client.call(self.SERVICE, "SkipStudyPhase", body or {})

    def get_current_study_session(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.school.v1.StudyService/GetCurrentStudySession``."""
        return self._client.call(self.SERVICE, "GetCurrentStudySession", body or {})

    def log_study_session(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.school.v1.StudyService/LogStudySession``."""
        return self._client.call(self.SERVICE, "LogStudySession", body or {})

    def update_study_session(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.school.v1.StudyService/UpdateStudySession``."""
        return self._client.call(self.SERVICE, "UpdateStudySession", body or {})

    def delete_study_session(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.school.v1.StudyService/DeleteStudySession``."""
        return self._client.call(self.SERVICE, "DeleteStudySession", body or {})

    def list_study_sessions(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.school.v1.StudyService/ListStudySessions``."""
        return self._client.call(self.SERVICE, "ListStudySessions", body or {})

    def get_study_summary(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.school.v1.StudyService/GetStudySummary``."""
        return self._client.call(self.SERVICE, "GetStudySummary", body or {})

    def get_study_progress(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.school.v1.StudyService/GetStudyProgress``."""
        return self._client.call(self.SERVICE, "GetStudyProgress", body or {})

    def get_study_heatmap(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.school.v1.StudyService/GetStudyHeatmap``."""
        return self._client.call(self.SERVICE, "GetStudyHeatmap", body or {})

    def list_studying_friends(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.school.v1.StudyService/ListStudyingFriends``."""
        return self._client.call(self.SERVICE, "ListStudyingFriends", body or {})

    def get_study_ranking(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.school.v1.StudyService/GetStudyRanking``."""
        return self._client.call(self.SERVICE, "GetStudyRanking", body or {})

    def cheer_study(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.school.v1.StudyService/CheerStudy``."""
        return self._client.call(self.SERVICE, "CheerStudy", body or {})

    def list_study_cheers(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.school.v1.StudyService/ListStudyCheers``."""
        return self._client.call(self.SERVICE, "ListStudyCheers", body or {})

class TimetableService:
    """Host client for ``tokuly.school.v1.TimetableService``."""

    SERVICE = "tokuly.school.v1.TimetableService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def list_layout_presets(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.school.v1.TimetableService/ListLayoutPresets``."""
        return self._client.call(self.SERVICE, "ListLayoutPresets", body or {})

    def list_subjects(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.school.v1.TimetableService/ListSubjects``."""
        return self._client.call(self.SERVICE, "ListSubjects", body or {})

    def create_subject(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.school.v1.TimetableService/CreateSubject``."""
        return self._client.call(self.SERVICE, "CreateSubject", body or {})

    def update_subject(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.school.v1.TimetableService/UpdateSubject``."""
        return self._client.call(self.SERVICE, "UpdateSubject", body or {})

    def delete_subject(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.school.v1.TimetableService/DeleteSubject``."""
        return self._client.call(self.SERVICE, "DeleteSubject", body or {})

    def list_terms(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.school.v1.TimetableService/ListTerms``."""
        return self._client.call(self.SERVICE, "ListTerms", body or {})

    def get_term(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.school.v1.TimetableService/GetTerm``."""
        return self._client.call(self.SERVICE, "GetTerm", body or {})

    def create_term(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.school.v1.TimetableService/CreateTerm``."""
        return self._client.call(self.SERVICE, "CreateTerm", body or {})

    def update_term(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.school.v1.TimetableService/UpdateTerm``."""
        return self._client.call(self.SERVICE, "UpdateTerm", body or {})

    def delete_term(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.school.v1.TimetableService/DeleteTerm``."""
        return self._client.call(self.SERVICE, "DeleteTerm", body or {})

    def put_timetable_entries(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.school.v1.TimetableService/PutTimetableEntries``."""
        return self._client.call(self.SERVICE, "PutTimetableEntries", body or {})

    def delete_timetable_entries(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.school.v1.TimetableService/DeleteTimetableEntries``."""
        return self._client.call(self.SERVICE, "DeleteTimetableEntries", body or {})

    def create_timetable_change(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.school.v1.TimetableService/CreateTimetableChange``."""
        return self._client.call(self.SERVICE, "CreateTimetableChange", body or {})

    def delete_timetable_change(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.school.v1.TimetableService/DeleteTimetableChange``."""
        return self._client.call(self.SERVICE, "DeleteTimetableChange", body or {})

    def create_day_override(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.school.v1.TimetableService/CreateDayOverride``."""
        return self._client.call(self.SERVICE, "CreateDayOverride", body or {})

    def delete_day_override(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.school.v1.TimetableService/DeleteDayOverride``."""
        return self._client.call(self.SERVICE, "DeleteDayOverride", body or {})

    def get_day(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.school.v1.TimetableService/GetDay``."""
        return self._client.call(self.SERVICE, "GetDay", body or {})

    def list_days(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.school.v1.TimetableService/ListDays``."""
        return self._client.call(self.SERVICE, "ListDays", body or {})

    def get_now(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.school.v1.TimetableService/GetNow``."""
        return self._client.call(self.SERVICE, "GetNow", body or {})

    def list_friend_timetables(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.school.v1.TimetableService/ListFriendTimetables``."""
        return self._client.call(self.SERVICE, "ListFriendTimetables", body or {})

    def get_friend_timetable(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.school.v1.TimetableService/GetFriendTimetable``."""
        return self._client.call(self.SERVICE, "GetFriendTimetable", body or {})

    def copy_friend_timetable(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.school.v1.TimetableService/CopyFriendTimetable``."""
        return self._client.call(self.SERVICE, "CopyFriendTimetable", body or {})

    def find_common_free_periods(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.school.v1.TimetableService/FindCommonFreePeriods``."""
        return self._client.call(self.SERVICE, "FindCommonFreePeriods", body or {})

class SearchAdminService:
    """Host client for ``tokuly.search.v1.SearchAdminService``."""

    SERVICE = "tokuly.search.v1.SearchAdminService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def get_index_stats(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.search.v1.SearchAdminService/GetIndexStats``."""
        return self._client.call(self.SERVICE, "GetIndexStats", body or {})

    def reindex(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.search.v1.SearchAdminService/Reindex``."""
        return self._client.call(self.SERVICE, "Reindex", body or {})

    def delete_document(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.search.v1.SearchAdminService/DeleteDocument``."""
        return self._client.call(self.SERVICE, "DeleteDocument", body or {})

    def list_blocked_terms(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.search.v1.SearchAdminService/ListBlockedTerms``."""
        return self._client.call(self.SERVICE, "ListBlockedTerms", body or {})

    def add_blocked_term(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.search.v1.SearchAdminService/AddBlockedTerm``."""
        return self._client.call(self.SERVICE, "AddBlockedTerm", body or {})

    def remove_blocked_term(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.search.v1.SearchAdminService/RemoveBlockedTerm``."""
        return self._client.call(self.SERVICE, "RemoveBlockedTerm", body or {})

    def list_synonym_groups(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.search.v1.SearchAdminService/ListSynonymGroups``."""
        return self._client.call(self.SERVICE, "ListSynonymGroups", body or {})

    def save_synonym_group(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.search.v1.SearchAdminService/SaveSynonymGroup``."""
        return self._client.call(self.SERVICE, "SaveSynonymGroup", body or {})

    def delete_synonym_group(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.search.v1.SearchAdminService/DeleteSynonymGroup``."""
        return self._client.call(self.SERVICE, "DeleteSynonymGroup", body or {})

class SearchService:
    """Host client for ``tokuly.search.v1.SearchService``."""

    SERVICE = "tokuly.search.v1.SearchService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def search(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.search.v1.SearchService/Search``."""
        return self._client.call(self.SERVICE, "Search", body or {})

    def suggest(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.search.v1.SearchService/Suggest``."""
        return self._client.call(self.SERVICE, "Suggest", body or {})

    def get_trending(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.search.v1.SearchService/GetTrending``."""
        return self._client.call(self.SERVICE, "GetTrending", body or {})

    def list_recent_searches(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.search.v1.SearchService/ListRecentSearches``."""
        return self._client.call(self.SERVICE, "ListRecentSearches", body or {})

    def delete_recent_search(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.search.v1.SearchService/DeleteRecentSearch``."""
        return self._client.call(self.SERVICE, "DeleteRecentSearch", body or {})

    def clear_recent_searches(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.search.v1.SearchService/ClearRecentSearches``."""
        return self._client.call(self.SERVICE, "ClearRecentSearches", body or {})

    def set_history_paused(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.search.v1.SearchService/SetHistoryPaused``."""
        return self._client.call(self.SERVICE, "SetHistoryPaused", body or {})

class ShortAnalyticsService:
    """Host client for ``tokuly.shorts.v1.ShortAnalyticsService``."""

    SERVICE = "tokuly.shorts.v1.ShortAnalyticsService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def get_short_analytics(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.shorts.v1.ShortAnalyticsService/GetShortAnalytics``."""
        return self._client.call(self.SERVICE, "GetShortAnalytics", body or {})

    def get_channel_shorts_analytics(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.shorts.v1.ShortAnalyticsService/GetChannelShortsAnalytics``."""
        return self._client.call(self.SERVICE, "GetChannelShortsAnalytics", body or {})

class ShortDiscoveryService:
    """Host client for ``tokuly.shorts.v1.ShortDiscoveryService``."""

    SERVICE = "tokuly.shorts.v1.ShortDiscoveryService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def list_channel_shorts(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.shorts.v1.ShortDiscoveryService/ListChannelShorts``."""
        return self._client.call(self.SERVICE, "ListChannelShorts", body or {})

    def list_user_shorts(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.shorts.v1.ShortDiscoveryService/ListUserShorts``."""
        return self._client.call(self.SERVICE, "ListUserShorts", body or {})

    def get_hashtag(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.shorts.v1.ShortDiscoveryService/GetHashtag``."""
        return self._client.call(self.SERVICE, "GetHashtag", body or {})

    def list_hashtag_shorts(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.shorts.v1.ShortDiscoveryService/ListHashtagShorts``."""
        return self._client.call(self.SERVICE, "ListHashtagShorts", body or {})

    def list_trending_hashtags(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.shorts.v1.ShortDiscoveryService/ListTrendingHashtags``."""
        return self._client.call(self.SERVICE, "ListTrendingHashtags", body or {})

    def suggest_hashtags(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.shorts.v1.ShortDiscoveryService/SuggestHashtags``."""
        return self._client.call(self.SERVICE, "SuggestHashtags", body or {})

    def get_sound(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.shorts.v1.ShortDiscoveryService/GetSound``."""
        return self._client.call(self.SERVICE, "GetSound", body or {})

    def list_sound_shorts(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.shorts.v1.ShortDiscoveryService/ListSoundShorts``."""
        return self._client.call(self.SERVICE, "ListSoundShorts", body or {})

    def suggest_sounds(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.shorts.v1.ShortDiscoveryService/SuggestSounds``."""
        return self._client.call(self.SERVICE, "SuggestSounds", body or {})

class ShortFeedService:
    """Host client for ``tokuly.shorts.v1.ShortFeedService``."""

    SERVICE = "tokuly.shorts.v1.ShortFeedService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def get_for_you_feed(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.shorts.v1.ShortFeedService/GetForYouFeed``."""
        return self._client.call(self.SERVICE, "GetForYouFeed", body or {})

    def get_following_feed(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.shorts.v1.ShortFeedService/GetFollowingFeed``."""
        return self._client.call(self.SERVICE, "GetFollowingFeed", body or {})

    def get_friends_feed(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.shorts.v1.ShortFeedService/GetFriendsFeed``."""
        return self._client.call(self.SERVICE, "GetFriendsFeed", body or {})

    def report_playback(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.shorts.v1.ShortFeedService/ReportPlayback``."""
        return self._client.call(self.SERVICE, "ReportPlayback", body or {})

    def mark_not_interested(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.shorts.v1.ShortFeedService/MarkNotInterested``."""
        return self._client.call(self.SERVICE, "MarkNotInterested", body or {})

    def undo_not_interested(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.shorts.v1.ShortFeedService/UndoNotInterested``."""
        return self._client.call(self.SERVICE, "UndoNotInterested", body or {})

class ShortService:
    """Host client for ``tokuly.shorts.v1.ShortService``."""

    SERVICE = "tokuly.shorts.v1.ShortService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def create_short(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.shorts.v1.ShortService/CreateShort``."""
        return self._client.call(self.SERVICE, "CreateShort", body or {})

    def update_short(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.shorts.v1.ShortService/UpdateShort``."""
        return self._client.call(self.SERVICE, "UpdateShort", body or {})

    def delete_short(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.shorts.v1.ShortService/DeleteShort``."""
        return self._client.call(self.SERVICE, "DeleteShort", body or {})

    def get_short(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.shorts.v1.ShortService/GetShort``."""
        return self._client.call(self.SERVICE, "GetShort", body or {})

    def batch_get_shorts(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.shorts.v1.ShortService/BatchGetShorts``."""
        return self._client.call(self.SERVICE, "BatchGetShorts", body or {})

    def list_my_shorts(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.shorts.v1.ShortService/ListMyShorts``."""
        return self._client.call(self.SERVICE, "ListMyShorts", body or {})

    def pin_short(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.shorts.v1.ShortService/PinShort``."""
        return self._client.call(self.SERVICE, "PinShort", body or {})

    def unpin_short(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.shorts.v1.ShortService/UnpinShort``."""
        return self._client.call(self.SERVICE, "UnpinShort", body or {})

    def save_short(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.shorts.v1.ShortService/SaveShort``."""
        return self._client.call(self.SERVICE, "SaveShort", body or {})

    def unsave_short(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.shorts.v1.ShortService/UnsaveShort``."""
        return self._client.call(self.SERVICE, "UnsaveShort", body or {})

    def list_saved_shorts(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.shorts.v1.ShortService/ListSavedShorts``."""
        return self._client.call(self.SERVICE, "ListSavedShorts", body or {})

    def list_liked_shorts(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.shorts.v1.ShortService/ListLikedShorts``."""
        return self._client.call(self.SERVICE, "ListLikedShorts", body or {})

    def share_short(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.shorts.v1.ShortService/ShareShort``."""
        return self._client.call(self.SERVICE, "ShareShort", body or {})

    def list_remixes(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.shorts.v1.ShortService/ListRemixes``."""
        return self._client.call(self.SERVICE, "ListRemixes", body or {})

class CircleService:
    """Host client for ``tokuly.social.v1.CircleService``."""

    SERVICE = "tokuly.social.v1.CircleService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def list_circles(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.social.v1.CircleService/ListCircles``."""
        return self._client.call(self.SERVICE, "ListCircles", body or {})

    def get_circle(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.social.v1.CircleService/GetCircle``."""
        return self._client.call(self.SERVICE, "GetCircle", body or {})

    def create_circle(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.social.v1.CircleService/CreateCircle``."""
        return self._client.call(self.SERVICE, "CreateCircle", body or {})

    def update_circle(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.social.v1.CircleService/UpdateCircle``."""
        return self._client.call(self.SERVICE, "UpdateCircle", body or {})

    def delete_circle(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.social.v1.CircleService/DeleteCircle``."""
        return self._client.call(self.SERVICE, "DeleteCircle", body or {})

    def reorder_circles(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.social.v1.CircleService/ReorderCircles``."""
        return self._client.call(self.SERVICE, "ReorderCircles", body or {})

    def add_circle_members(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.social.v1.CircleService/AddCircleMembers``."""
        return self._client.call(self.SERVICE, "AddCircleMembers", body or {})

    def remove_circle_members(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.social.v1.CircleService/RemoveCircleMembers``."""
        return self._client.call(self.SERVICE, "RemoveCircleMembers", body or {})

    def list_circle_members(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.social.v1.CircleService/ListCircleMembers``."""
        return self._client.call(self.SERVICE, "ListCircleMembers", body or {})

    def list_circle_candidates(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.social.v1.CircleService/ListCircleCandidates``."""
        return self._client.call(self.SERVICE, "ListCircleCandidates", body or {})

class FollowService:
    """Host client for ``tokuly.social.v1.FollowService``."""

    SERVICE = "tokuly.social.v1.FollowService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def follow(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.social.v1.FollowService/Follow``."""
        return self._client.call(self.SERVICE, "Follow", body or {})

    def unfollow(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.social.v1.FollowService/Unfollow``."""
        return self._client.call(self.SERVICE, "Unfollow", body or {})

    def remove_follower(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.social.v1.FollowService/RemoveFollower``."""
        return self._client.call(self.SERVICE, "RemoveFollower", body or {})

    def list_follow_requests(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.social.v1.FollowService/ListFollowRequests``."""
        return self._client.call(self.SERVICE, "ListFollowRequests", body or {})

    def respond_follow_request(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.social.v1.FollowService/RespondFollowRequest``."""
        return self._client.call(self.SERVICE, "RespondFollowRequest", body or {})

    def cancel_follow_request(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.social.v1.FollowService/CancelFollowRequest``."""
        return self._client.call(self.SERVICE, "CancelFollowRequest", body or {})

    def list_follows(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.social.v1.FollowService/ListFollows``."""
        return self._client.call(self.SERVICE, "ListFollows", body or {})

    def get_follow_summary(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.social.v1.FollowService/GetFollowSummary``."""
        return self._client.call(self.SERVICE, "GetFollowSummary", body or {})

    def update_follow_prefs(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.social.v1.FollowService/UpdateFollowPrefs``."""
        return self._client.call(self.SERVICE, "UpdateFollowPrefs", body or {})

    def get_follow_settings(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.social.v1.FollowService/GetFollowSettings``."""
        return self._client.call(self.SERVICE, "GetFollowSettings", body or {})

    def update_follow_settings(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.social.v1.FollowService/UpdateFollowSettings``."""
        return self._client.call(self.SERVICE, "UpdateFollowSettings", body or {})

    def list_follow_suggestions(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.social.v1.FollowService/ListFollowSuggestions``."""
        return self._client.call(self.SERVICE, "ListFollowSuggestions", body or {})

    def dismiss_follow_suggestion(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.social.v1.FollowService/DismissFollowSuggestion``."""
        return self._client.call(self.SERVICE, "DismissFollowSuggestion", body or {})

class FriendService:
    """Host client for ``tokuly.social.v1.FriendService``."""

    SERVICE = "tokuly.social.v1.FriendService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def send_friend_request(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.social.v1.FriendService/SendFriendRequest``."""
        return self._client.call(self.SERVICE, "SendFriendRequest", body or {})

    def cancel_friend_request(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.social.v1.FriendService/CancelFriendRequest``."""
        return self._client.call(self.SERVICE, "CancelFriendRequest", body or {})

    def respond_friend_request(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.social.v1.FriendService/RespondFriendRequest``."""
        return self._client.call(self.SERVICE, "RespondFriendRequest", body or {})

    def list_friend_requests(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.social.v1.FriendService/ListFriendRequests``."""
        return self._client.call(self.SERVICE, "ListFriendRequests", body or {})

    def list_friends(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.social.v1.FriendService/ListFriends``."""
        return self._client.call(self.SERVICE, "ListFriends", body or {})

    def remove_friend(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.social.v1.FriendService/RemoveFriend``."""
        return self._client.call(self.SERVICE, "RemoveFriend", body or {})

    def get_friendship(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.social.v1.FriendService/GetFriendship``."""
        return self._client.call(self.SERVICE, "GetFriendship", body or {})

    def update_friend_prefs(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.social.v1.FriendService/UpdateFriendPrefs``."""
        return self._client.call(self.SERVICE, "UpdateFriendPrefs", body or {})

    def list_best_friends(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.social.v1.FriendService/ListBestFriends``."""
        return self._client.call(self.SERVICE, "ListBestFriends", body or {})

    def list_suggestions(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.social.v1.FriendService/ListSuggestions``."""
        return self._client.call(self.SERVICE, "ListSuggestions", body or {})

    def dismiss_suggestion(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.social.v1.FriendService/DismissSuggestion``."""
        return self._client.call(self.SERVICE, "DismissSuggestion", body or {})

    def match_contacts(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.social.v1.FriendService/MatchContacts``."""
        return self._client.call(self.SERVICE, "MatchContacts", body or {})

    def block_user(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.social.v1.FriendService/BlockUser``."""
        return self._client.call(self.SERVICE, "BlockUser", body or {})

    def unblock_user(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.social.v1.FriendService/UnblockUser``."""
        return self._client.call(self.SERVICE, "UnblockUser", body or {})

    def list_blocked_users(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.social.v1.FriendService/ListBlockedUsers``."""
        return self._client.call(self.SERVICE, "ListBlockedUsers", body or {})

    def get_my_invite(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.social.v1.FriendService/GetMyInvite``."""
        return self._client.call(self.SERVICE, "GetMyInvite", body or {})

    def reset_my_invite(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.social.v1.FriendService/ResetMyInvite``."""
        return self._client.call(self.SERVICE, "ResetMyInvite", body or {})

    def resolve_invite(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.social.v1.FriendService/ResolveInvite``."""
        return self._client.call(self.SERVICE, "ResolveInvite", body or {})

    def list_intros(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.social.v1.FriendService/ListIntros``."""
        return self._client.call(self.SERVICE, "ListIntros", body or {})

    def discover_nearby(self, body: dict | None = None) -> Iterator[dict]:
        """Server-streaming RPC ``/tokuly.social.v1.FriendService/DiscoverNearby`` (incremental)."""
        return self._client.stream(self.SERVICE, "DiscoverNearby", body or {})

class InteractionService:
    """Host client for ``tokuly.social.v1.InteractionService``."""

    SERVICE = "tokuly.social.v1.InteractionService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def bump(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.social.v1.InteractionService/Bump``."""
        return self._client.call(self.SERVICE, "Bump", body or {})

    def list_bumps(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.social.v1.InteractionService/ListBumps``."""
        return self._client.call(self.SERVICE, "ListBumps", body or {})

    def buzz(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.social.v1.InteractionService/Buzz``."""
        return self._client.call(self.SERVICE, "Buzz", body or {})

    def knock(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.social.v1.InteractionService/Knock``."""
        return self._client.call(self.SERVICE, "Knock", body or {})

    def send_map_reaction(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.social.v1.InteractionService/SendMapReaction``."""
        return self._client.call(self.SERVICE, "SendMapReaction", body or {})

    def list_pending_map_reactions(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.social.v1.InteractionService/ListPendingMapReactions``."""
        return self._client.call(self.SERVICE, "ListPendingMapReactions", body or {})

    def ack_map_reactions(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.social.v1.InteractionService/AckMapReactions``."""
        return self._client.call(self.SERVICE, "AckMapReactions", body or {})

    def record_map_view(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.social.v1.InteractionService/RecordMapView``."""
        return self._client.call(self.SERVICE, "RecordMapView", body or {})

    def get_map_views(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.social.v1.InteractionService/GetMapViews``."""
        return self._client.call(self.SERVICE, "GetMapViews", body or {})

class HangoutService:
    """Host client for ``tokuly.spaces.v1.HangoutService``."""

    SERVICE = "tokuly.spaces.v1.HangoutService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def create_hangout(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.spaces.v1.HangoutService/CreateHangout``."""
        return self._client.call(self.SERVICE, "CreateHangout", body or {})

    def update_hangout(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.spaces.v1.HangoutService/UpdateHangout``."""
        return self._client.call(self.SERVICE, "UpdateHangout", body or {})

    def delete_hangout(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.spaces.v1.HangoutService/DeleteHangout``."""
        return self._client.call(self.SERVICE, "DeleteHangout", body or {})

    def get_hangout(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.spaces.v1.HangoutService/GetHangout``."""
        return self._client.call(self.SERVICE, "GetHangout", body or {})

    def list_hangouts(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.spaces.v1.HangoutService/ListHangouts``."""
        return self._client.call(self.SERVICE, "ListHangouts", body or {})

    def invite_to_hangout(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.spaces.v1.HangoutService/InviteToHangout``."""
        return self._client.call(self.SERVICE, "InviteToHangout", body or {})

    def respond_to_hangout_invite(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.spaces.v1.HangoutService/RespondToHangoutInvite``."""
        return self._client.call(self.SERVICE, "RespondToHangoutInvite", body or {})

    def remove_hangout_member(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.spaces.v1.HangoutService/RemoveHangoutMember``."""
        return self._client.call(self.SERVICE, "RemoveHangoutMember", body or {})

    def quit_hangout(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.spaces.v1.HangoutService/QuitHangout``."""
        return self._client.call(self.SERVICE, "QuitHangout", body or {})

    def transfer_hangout(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.spaces.v1.HangoutService/TransferHangout``."""
        return self._client.call(self.SERVICE, "TransferHangout", body or {})

    def set_hangout_muted(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.spaces.v1.HangoutService/SetHangoutMuted``."""
        return self._client.call(self.SERVICE, "SetHangoutMuted", body or {})

    def join_hangout(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.spaces.v1.HangoutService/JoinHangout``."""
        return self._client.call(self.SERVICE, "JoinHangout", body or {})

    def leave_hangout(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.spaces.v1.HangoutService/LeaveHangout``."""
        return self._client.call(self.SERVICE, "LeaveHangout", body or {})

class SpaceService:
    """Host client for ``tokuly.spaces.v1.SpaceService``."""

    SERVICE = "tokuly.spaces.v1.SpaceService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def get_spaces_config(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.spaces.v1.SpaceService/GetSpacesConfig``."""
        return self._client.call(self.SERVICE, "GetSpacesConfig", body or {})

    def create_space(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.spaces.v1.SpaceService/CreateSpace``."""
        return self._client.call(self.SERVICE, "CreateSpace", body or {})

    def update_space(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.spaces.v1.SpaceService/UpdateSpace``."""
        return self._client.call(self.SERVICE, "UpdateSpace", body or {})

    def start_space(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.spaces.v1.SpaceService/StartSpace``."""
        return self._client.call(self.SERVICE, "StartSpace", body or {})

    def cancel_space(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.spaces.v1.SpaceService/CancelSpace``."""
        return self._client.call(self.SERVICE, "CancelSpace", body or {})

    def end_space(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.spaces.v1.SpaceService/EndSpace``."""
        return self._client.call(self.SERVICE, "EndSpace", body or {})

    def delete_space(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.spaces.v1.SpaceService/DeleteSpace``."""
        return self._client.call(self.SERVICE, "DeleteSpace", body or {})

    def get_space(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.spaces.v1.SpaceService/GetSpace``."""
        return self._client.call(self.SERVICE, "GetSpace", body or {})

    def join_space(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.spaces.v1.SpaceService/JoinSpace``."""
        return self._client.call(self.SERVICE, "JoinSpace", body or {})

    def leave_space(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.spaces.v1.SpaceService/LeaveSpace``."""
        return self._client.call(self.SERVICE, "LeaveSpace", body or {})

    def list_participants(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.spaces.v1.SpaceService/ListParticipants``."""
        return self._client.call(self.SERVICE, "ListParticipants", body or {})

    def set_hand_raised(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.spaces.v1.SpaceService/SetHandRaised``."""
        return self._client.call(self.SERVICE, "SetHandRaised", body or {})

    def invite_to_stage(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.spaces.v1.SpaceService/InviteToStage``."""
        return self._client.call(self.SERVICE, "InviteToStage", body or {})

    def respond_to_stage_invite(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.spaces.v1.SpaceService/RespondToStageInvite``."""
        return self._client.call(self.SERVICE, "RespondToStageInvite", body or {})

    def move_to_audience(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.spaces.v1.SpaceService/MoveToAudience``."""
        return self._client.call(self.SERVICE, "MoveToAudience", body or {})

    def set_cohost(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.spaces.v1.SpaceService/SetCohost``."""
        return self._client.call(self.SERVICE, "SetCohost", body or {})

    def transfer_host(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.spaces.v1.SpaceService/TransferHost``."""
        return self._client.call(self.SERVICE, "TransferHost", body or {})

    def mute_speaker(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.spaces.v1.SpaceService/MuteSpeaker``."""
        return self._client.call(self.SERVICE, "MuteSpeaker", body or {})

    def remove_participant(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.spaces.v1.SpaceService/RemoveParticipant``."""
        return self._client.call(self.SERVICE, "RemoveParticipant", body or {})

    def unban_user(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.spaces.v1.SpaceService/UnbanUser``."""
        return self._client.call(self.SERVICE, "UnbanUser", body or {})

    def list_bans(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.spaces.v1.SpaceService/ListBans``."""
        return self._client.call(self.SERVICE, "ListBans", body or {})

    def send_reaction(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.spaces.v1.SpaceService/SendReaction``."""
        return self._client.call(self.SERVICE, "SendReaction", body or {})

    def set_pin(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.spaces.v1.SpaceService/SetPin``."""
        return self._client.call(self.SERVICE, "SetPin", body or {})

    def invite_to_space(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.spaces.v1.SpaceService/InviteToSpace``."""
        return self._client.call(self.SERVICE, "InviteToSpace", body or {})

    def revoke_space_invite(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.spaces.v1.SpaceService/RevokeSpaceInvite``."""
        return self._client.call(self.SERVICE, "RevokeSpaceInvite", body or {})

    def list_space_invites(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.spaces.v1.SpaceService/ListSpaceInvites``."""
        return self._client.call(self.SERVICE, "ListSpaceInvites", body or {})

    def set_reminder(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.spaces.v1.SpaceService/SetReminder``."""
        return self._client.call(self.SERVICE, "SetReminder", body or {})

    def list_live_spaces(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.spaces.v1.SpaceService/ListLiveSpaces``."""
        return self._client.call(self.SERVICE, "ListLiveSpaces", body or {})

    def list_upcoming_spaces(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.spaces.v1.SpaceService/ListUpcomingSpaces``."""
        return self._client.call(self.SERVICE, "ListUpcomingSpaces", body or {})

    def list_my_spaces(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.spaces.v1.SpaceService/ListMySpaces``."""
        return self._client.call(self.SERVICE, "ListMySpaces", body or {})

    def list_popular_tags(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.spaces.v1.SpaceService/ListPopularTags``."""
        return self._client.call(self.SERVICE, "ListPopularTags", body or {})

    def list_friends_in_rooms(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.spaces.v1.SpaceService/ListFriendsInRooms``."""
        return self._client.call(self.SERVICE, "ListFriendsInRooms", body or {})

class StampLibraryService:
    """Host client for ``tokuly.stamp.v1.StampLibraryService``."""

    SERVICE = "tokuly.stamp.v1.StampLibraryService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def get_library(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.stamp.v1.StampLibraryService/GetLibrary``."""
        return self._client.call(self.SERVICE, "GetLibrary", body or {})

    def list_installed_packs(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.stamp.v1.StampLibraryService/ListInstalledPacks``."""
        return self._client.call(self.SERVICE, "ListInstalledPacks", body or {})

    def install_pack(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.stamp.v1.StampLibraryService/InstallPack``."""
        return self._client.call(self.SERVICE, "InstallPack", body or {})

    def uninstall_pack(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.stamp.v1.StampLibraryService/UninstallPack``."""
        return self._client.call(self.SERVICE, "UninstallPack", body or {})

    def reorder_installed_packs(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.stamp.v1.StampLibraryService/ReorderInstalledPacks``."""
        return self._client.call(self.SERVICE, "ReorderInstalledPacks", body or {})

    def purchase_pack(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.stamp.v1.StampLibraryService/PurchasePack``."""
        return self._client.call(self.SERVICE, "PurchasePack", body or {})

    def list_purchased_packs(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.stamp.v1.StampLibraryService/ListPurchasedPacks``."""
        return self._client.call(self.SERVICE, "ListPurchasedPacks", body or {})

    def list_favorite_stamps(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.stamp.v1.StampLibraryService/ListFavoriteStamps``."""
        return self._client.call(self.SERVICE, "ListFavoriteStamps", body or {})

    def favorite_stamp(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.stamp.v1.StampLibraryService/FavoriteStamp``."""
        return self._client.call(self.SERVICE, "FavoriteStamp", body or {})

    def unfavorite_stamp(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.stamp.v1.StampLibraryService/UnfavoriteStamp``."""
        return self._client.call(self.SERVICE, "UnfavoriteStamp", body or {})

    def list_recent_stamps(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.stamp.v1.StampLibraryService/ListRecentStamps``."""
        return self._client.call(self.SERVICE, "ListRecentStamps", body or {})

    def clear_recent_stamps(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.stamp.v1.StampLibraryService/ClearRecentStamps``."""
        return self._client.call(self.SERVICE, "ClearRecentStamps", body or {})

    def save_stamp(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.stamp.v1.StampLibraryService/SaveStamp``."""
        return self._client.call(self.SERVICE, "SaveStamp", body or {})

    def cut_out_subject(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.stamp.v1.StampLibraryService/CutOutSubject``."""
        return self._client.call(self.SERVICE, "CutOutSubject", body or {})

    def create_personal_stamp(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.stamp.v1.StampLibraryService/CreatePersonalStamp``."""
        return self._client.call(self.SERVICE, "CreatePersonalStamp", body or {})

    def list_personal_stamps(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.stamp.v1.StampLibraryService/ListPersonalStamps``."""
        return self._client.call(self.SERVICE, "ListPersonalStamps", body or {})

    def update_personal_stamp(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.stamp.v1.StampLibraryService/UpdatePersonalStamp``."""
        return self._client.call(self.SERVICE, "UpdatePersonalStamp", body or {})

    def delete_personal_stamp(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.stamp.v1.StampLibraryService/DeletePersonalStamp``."""
        return self._client.call(self.SERVICE, "DeletePersonalStamp", body or {})

    def reorder_personal_stamps(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.stamp.v1.StampLibraryService/ReorderPersonalStamps``."""
        return self._client.call(self.SERVICE, "ReorderPersonalStamps", body or {})

    def search_library_stamps(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.stamp.v1.StampLibraryService/SearchLibraryStamps``."""
        return self._client.call(self.SERVICE, "SearchLibraryStamps", body or {})

    def list_usage_log(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.stamp.v1.StampLibraryService/ListUsageLog``."""
        return self._client.call(self.SERVICE, "ListUsageLog", body or {})

class StampReviewService:
    """Host client for ``tokuly.stamp.v1.StampReviewService``."""

    SERVICE = "tokuly.stamp.v1.StampReviewService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def list_review_queue(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.stamp.v1.StampReviewService/ListReviewQueue``."""
        return self._client.call(self.SERVICE, "ListReviewQueue", body or {})

    def approve_pack(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.stamp.v1.StampReviewService/ApprovePack``."""
        return self._client.call(self.SERVICE, "ApprovePack", body or {})

    def reject_pack(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.stamp.v1.StampReviewService/RejectPack``."""
        return self._client.call(self.SERVICE, "RejectPack", body or {})

    def set_creator_trusted(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.stamp.v1.StampReviewService/SetCreatorTrusted``."""
        return self._client.call(self.SERVICE, "SetCreatorTrusted", body or {})

    def get_creator_trusted(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.stamp.v1.StampReviewService/GetCreatorTrusted``."""
        return self._client.call(self.SERVICE, "GetCreatorTrusted", body or {})

    def set_pack_featured(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.stamp.v1.StampReviewService/SetPackFeatured``."""
        return self._client.call(self.SERVICE, "SetPackFeatured", body or {})

class StampStoreService:
    """Host client for ``tokuly.stamp.v1.StampStoreService``."""

    SERVICE = "tokuly.stamp.v1.StampStoreService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def get_store_home(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.stamp.v1.StampStoreService/GetStoreHome``."""
        return self._client.call(self.SERVICE, "GetStoreHome", body or {})

    def list_store_packs(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.stamp.v1.StampStoreService/ListStorePacks``."""
        return self._client.call(self.SERVICE, "ListStorePacks", body or {})

    def search_packs(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.stamp.v1.StampStoreService/SearchPacks``."""
        return self._client.call(self.SERVICE, "SearchPacks", body or {})

    def list_popular_tags(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.stamp.v1.StampStoreService/ListPopularTags``."""
        return self._client.call(self.SERVICE, "ListPopularTags", body or {})

    def list_creator_packs(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.stamp.v1.StampStoreService/ListCreatorPacks``."""
        return self._client.call(self.SERVICE, "ListCreatorPacks", body or {})

    def get_pack(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.stamp.v1.StampStoreService/GetPack``."""
        return self._client.call(self.SERVICE, "GetPack", body or {})

    def get_stamp(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.stamp.v1.StampStoreService/GetStamp``."""
        return self._client.call(self.SERVICE, "GetStamp", body or {})

class StampStudioService:
    """Host client for ``tokuly.stamp.v1.StampStudioService``."""

    SERVICE = "tokuly.stamp.v1.StampStudioService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def get_creator_profile(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.stamp.v1.StampStudioService/GetCreatorProfile``."""
        return self._client.call(self.SERVICE, "GetCreatorProfile", body or {})

    def list_my_packs(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.stamp.v1.StampStudioService/ListMyPacks``."""
        return self._client.call(self.SERVICE, "ListMyPacks", body or {})

    def create_pack(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.stamp.v1.StampStudioService/CreatePack``."""
        return self._client.call(self.SERVICE, "CreatePack", body or {})

    def update_pack(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.stamp.v1.StampStudioService/UpdatePack``."""
        return self._client.call(self.SERVICE, "UpdatePack", body or {})

    def delete_pack(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.stamp.v1.StampStudioService/DeletePack``."""
        return self._client.call(self.SERVICE, "DeletePack", body or {})

    def add_stamps(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.stamp.v1.StampStudioService/AddStamps``."""
        return self._client.call(self.SERVICE, "AddStamps", body or {})

    def update_stamp(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.stamp.v1.StampStudioService/UpdateStamp``."""
        return self._client.call(self.SERVICE, "UpdateStamp", body or {})

    def remove_stamp(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.stamp.v1.StampStudioService/RemoveStamp``."""
        return self._client.call(self.SERVICE, "RemoveStamp", body or {})

    def reorder_stamps(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.stamp.v1.StampStudioService/ReorderStamps``."""
        return self._client.call(self.SERVICE, "ReorderStamps", body or {})

    def submit_pack(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.stamp.v1.StampStudioService/SubmitPack``."""
        return self._client.call(self.SERVICE, "SubmitPack", body or {})

    def unpublish_pack(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.stamp.v1.StampStudioService/UnpublishPack``."""
        return self._client.call(self.SERVICE, "UnpublishPack", body or {})

    def get_pack_stats(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.stamp.v1.StampStudioService/GetPackStats``."""
        return self._client.call(self.SERVICE, "GetPackStats", body or {})

class ChannelService:
    """Host client for ``tokuly.video.v1.ChannelService``."""

    SERVICE = "tokuly.video.v1.ChannelService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def create_channel(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.video.v1.ChannelService/CreateChannel``."""
        return self._client.call(self.SERVICE, "CreateChannel", body or {})

    def update_channel(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.video.v1.ChannelService/UpdateChannel``."""
        return self._client.call(self.SERVICE, "UpdateChannel", body or {})

    def delete_channel(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.video.v1.ChannelService/DeleteChannel``."""
        return self._client.call(self.SERVICE, "DeleteChannel", body or {})

    def list_my_channels(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.video.v1.ChannelService/ListMyChannels``."""
        return self._client.call(self.SERVICE, "ListMyChannels", body or {})

    def set_default_channel(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.video.v1.ChannelService/SetDefaultChannel``."""
        return self._client.call(self.SERVICE, "SetDefaultChannel", body or {})

    def check_channel_handle(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.video.v1.ChannelService/CheckChannelHandle``."""
        return self._client.call(self.SERVICE, "CheckChannelHandle", body or {})

    def get_channel(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.video.v1.ChannelService/GetChannel``."""
        return self._client.call(self.SERVICE, "GetChannel", body or {})

    def get_channel_page(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.video.v1.ChannelService/GetChannelPage``."""
        return self._client.call(self.SERVICE, "GetChannelPage", body or {})

    def list_channel_videos(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.video.v1.ChannelService/ListChannelVideos``."""
        return self._client.call(self.SERVICE, "ListChannelVideos", body or {})

    def subscribe(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.video.v1.ChannelService/Subscribe``."""
        return self._client.call(self.SERVICE, "Subscribe", body or {})

    def unsubscribe(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.video.v1.ChannelService/Unsubscribe``."""
        return self._client.call(self.SERVICE, "Unsubscribe", body or {})

    def list_subscriptions(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.video.v1.ChannelService/ListSubscriptions``."""
        return self._client.call(self.SERVICE, "ListSubscriptions", body or {})

    def list_subscribers(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.video.v1.ChannelService/ListSubscribers``."""
        return self._client.call(self.SERVICE, "ListSubscribers", body or {})

    def list_recommended_channels(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.video.v1.ChannelService/ListRecommendedChannels``."""
        return self._client.call(self.SERVICE, "ListRecommendedChannels", body or {})

class PlaybackService:
    """Host client for ``tokuly.video.v1.PlaybackService``."""

    SERVICE = "tokuly.video.v1.PlaybackService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def start_playback(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.video.v1.PlaybackService/StartPlayback``."""
        return self._client.call(self.SERVICE, "StartPlayback", body or {})

    def report_playback(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.video.v1.PlaybackService/ReportPlayback``."""
        return self._client.call(self.SERVICE, "ReportPlayback", body or {})

    def list_watch_history(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.video.v1.PlaybackService/ListWatchHistory``."""
        return self._client.call(self.SERVICE, "ListWatchHistory", body or {})

    def remove_watch_history_item(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.video.v1.PlaybackService/RemoveWatchHistoryItem``."""
        return self._client.call(self.SERVICE, "RemoveWatchHistoryItem", body or {})

    def clear_watch_history(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.video.v1.PlaybackService/ClearWatchHistory``."""
        return self._client.call(self.SERVICE, "ClearWatchHistory", body or {})

    def get_watch_history_settings(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.video.v1.PlaybackService/GetWatchHistorySettings``."""
        return self._client.call(self.SERVICE, "GetWatchHistorySettings", body or {})

    def set_watch_history_paused(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.video.v1.PlaybackService/SetWatchHistoryPaused``."""
        return self._client.call(self.SERVICE, "SetWatchHistoryPaused", body or {})

class PlaylistService:
    """Host client for ``tokuly.video.v1.PlaylistService``."""

    SERVICE = "tokuly.video.v1.PlaylistService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def create_playlist(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.video.v1.PlaylistService/CreatePlaylist``."""
        return self._client.call(self.SERVICE, "CreatePlaylist", body or {})

    def update_playlist(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.video.v1.PlaylistService/UpdatePlaylist``."""
        return self._client.call(self.SERVICE, "UpdatePlaylist", body or {})

    def delete_playlist(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.video.v1.PlaylistService/DeletePlaylist``."""
        return self._client.call(self.SERVICE, "DeletePlaylist", body or {})

    def get_playlist(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.video.v1.PlaylistService/GetPlaylist``."""
        return self._client.call(self.SERVICE, "GetPlaylist", body or {})

    def list_my_playlists(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.video.v1.PlaylistService/ListMyPlaylists``."""
        return self._client.call(self.SERVICE, "ListMyPlaylists", body or {})

    def list_channel_playlists(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.video.v1.PlaylistService/ListChannelPlaylists``."""
        return self._client.call(self.SERVICE, "ListChannelPlaylists", body or {})

    def list_playlist_items(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.video.v1.PlaylistService/ListPlaylistItems``."""
        return self._client.call(self.SERVICE, "ListPlaylistItems", body or {})

    def add_playlist_item(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.video.v1.PlaylistService/AddPlaylistItem``."""
        return self._client.call(self.SERVICE, "AddPlaylistItem", body or {})

    def remove_playlist_item(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.video.v1.PlaylistService/RemovePlaylistItem``."""
        return self._client.call(self.SERVICE, "RemovePlaylistItem", body or {})

    def move_playlist_item(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.video.v1.PlaylistService/MovePlaylistItem``."""
        return self._client.call(self.SERVICE, "MovePlaylistItem", body or {})

class StudioAnalyticsService:
    """Host client for ``tokuly.video.v1.StudioAnalyticsService``."""

    SERVICE = "tokuly.video.v1.StudioAnalyticsService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def get_channel_analytics(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.video.v1.StudioAnalyticsService/GetChannelAnalytics``."""
        return self._client.call(self.SERVICE, "GetChannelAnalytics", body or {})

    def get_video_analytics(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.video.v1.StudioAnalyticsService/GetVideoAnalytics``."""
        return self._client.call(self.SERVICE, "GetVideoAnalytics", body or {})

    def get_realtime_analytics(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.video.v1.StudioAnalyticsService/GetRealtimeAnalytics``."""
        return self._client.call(self.SERVICE, "GetRealtimeAnalytics", body or {})

class VideoFeedService:
    """Host client for ``tokuly.video.v1.VideoFeedService``."""

    SERVICE = "tokuly.video.v1.VideoFeedService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def get_home_feed(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.video.v1.VideoFeedService/GetHomeFeed``."""
        return self._client.call(self.SERVICE, "GetHomeFeed", body or {})

    def get_subscriptions_feed(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.video.v1.VideoFeedService/GetSubscriptionsFeed``."""
        return self._client.call(self.SERVICE, "GetSubscriptionsFeed", body or {})

    def list_trending(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.video.v1.VideoFeedService/ListTrending``."""
        return self._client.call(self.SERVICE, "ListTrending", body or {})

    def list_related_videos(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.video.v1.VideoFeedService/ListRelatedVideos``."""
        return self._client.call(self.SERVICE, "ListRelatedVideos", body or {})

    def mark_not_interested(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.video.v1.VideoFeedService/MarkNotInterested``."""
        return self._client.call(self.SERVICE, "MarkNotInterested", body or {})

    def undo_not_interested(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.video.v1.VideoFeedService/UndoNotInterested``."""
        return self._client.call(self.SERVICE, "UndoNotInterested", body or {})

class VideoService:
    """Host client for ``tokuly.video.v1.VideoService``."""

    SERVICE = "tokuly.video.v1.VideoService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def create_video(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.video.v1.VideoService/CreateVideo``."""
        return self._client.call(self.SERVICE, "CreateVideo", body or {})

    def update_video(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.video.v1.VideoService/UpdateVideo``."""
        return self._client.call(self.SERVICE, "UpdateVideo", body or {})

    def publish_video(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.video.v1.VideoService/PublishVideo``."""
        return self._client.call(self.SERVICE, "PublishVideo", body or {})

    def unpublish_video(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.video.v1.VideoService/UnpublishVideo``."""
        return self._client.call(self.SERVICE, "UnpublishVideo", body or {})

    def delete_video(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.video.v1.VideoService/DeleteVideo``."""
        return self._client.call(self.SERVICE, "DeleteVideo", body or {})

    def get_video(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.video.v1.VideoService/GetVideo``."""
        return self._client.call(self.SERVICE, "GetVideo", body or {})

    def batch_get_videos(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.video.v1.VideoService/BatchGetVideos``."""
        return self._client.call(self.SERVICE, "BatchGetVideos", body or {})

    def list_studio_videos(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.video.v1.VideoService/ListStudioVideos``."""
        return self._client.call(self.SERVICE, "ListStudioVideos", body or {})

    def rate_video(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.video.v1.VideoService/RateVideo``."""
        return self._client.call(self.SERVICE, "RateVideo", body or {})

    def suggest_games(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.video.v1.VideoService/SuggestGames``."""
        return self._client.call(self.SERVICE, "SuggestGames", body or {})

    def add_subtitle(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.video.v1.VideoService/AddSubtitle``."""
        return self._client.call(self.SERVICE, "AddSubtitle", body or {})

    def update_subtitle(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.video.v1.VideoService/UpdateSubtitle``."""
        return self._client.call(self.SERVICE, "UpdateSubtitle", body or {})

    def delete_subtitle(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.video.v1.VideoService/DeleteSubtitle``."""
        return self._client.call(self.SERVICE, "DeleteSubtitle", body or {})

    def list_subtitles(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.video.v1.VideoService/ListSubtitles``."""
        return self._client.call(self.SERVICE, "ListSubtitles", body or {})

class WatchPartyService:
    """Host client for ``tokuly.video.v1.WatchPartyService``."""

    SERVICE = "tokuly.video.v1.WatchPartyService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def create_party(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.video.v1.WatchPartyService/CreateParty``."""
        return self._client.call(self.SERVICE, "CreateParty", body or {})

    def preview_party(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.video.v1.WatchPartyService/PreviewParty``."""
        return self._client.call(self.SERVICE, "PreviewParty", body or {})

    def join_party(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.video.v1.WatchPartyService/JoinParty``."""
        return self._client.call(self.SERVICE, "JoinParty", body or {})

    def get_party(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.video.v1.WatchPartyService/GetParty``."""
        return self._client.call(self.SERVICE, "GetParty", body or {})

    def heartbeat_party(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.video.v1.WatchPartyService/HeartbeatParty``."""
        return self._client.call(self.SERVICE, "HeartbeatParty", body or {})

    def leave_party(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.video.v1.WatchPartyService/LeaveParty``."""
        return self._client.call(self.SERVICE, "LeaveParty", body or {})

    def set_party_playback(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.video.v1.WatchPartyService/SetPartyPlayback``."""
        return self._client.call(self.SERVICE, "SetPartyPlayback", body or {})

    def set_party_video(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.video.v1.WatchPartyService/SetPartyVideo``."""
        return self._client.call(self.SERVICE, "SetPartyVideo", body or {})

    def set_party_member_role(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.video.v1.WatchPartyService/SetPartyMemberRole``."""
        return self._client.call(self.SERVICE, "SetPartyMemberRole", body or {})

    def remove_party_member(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.video.v1.WatchPartyService/RemovePartyMember``."""
        return self._client.call(self.SERVICE, "RemovePartyMember", body or {})

    def update_party(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.video.v1.WatchPartyService/UpdateParty``."""
        return self._client.call(self.SERVICE, "UpdateParty", body or {})

    def send_party_message(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.video.v1.WatchPartyService/SendPartyMessage``."""
        return self._client.call(self.SERVICE, "SendPartyMessage", body or {})

    def invite_to_party(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.video.v1.WatchPartyService/InviteToParty``."""
        return self._client.call(self.SERVICE, "InviteToParty", body or {})

    def end_party(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.video.v1.WatchPartyService/EndParty``."""
        return self._client.call(self.SERVICE, "EndParty", body or {})

class EarningsService:
    """Host client for ``tokuly.wallet.v1.EarningsService``."""

    SERVICE = "tokuly.wallet.v1.EarningsService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def get_earnings_summary(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.wallet.v1.EarningsService/GetEarningsSummary``."""
        return self._client.call(self.SERVICE, "GetEarningsSummary", body or {})

    def request_payout(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.wallet.v1.EarningsService/RequestPayout``."""
        return self._client.call(self.SERVICE, "RequestPayout", body or {})

    def cancel_payout_request(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.wallet.v1.EarningsService/CancelPayoutRequest``."""
        return self._client.call(self.SERVICE, "CancelPayoutRequest", body or {})

    def list_payout_requests(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.wallet.v1.EarningsService/ListPayoutRequests``."""
        return self._client.call(self.SERVICE, "ListPayoutRequests", body or {})

class WalletAdminService:
    """Host client for ``tokuly.wallet.v1.WalletAdminService``."""

    SERVICE = "tokuly.wallet.v1.WalletAdminService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def list_payout_queue(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.wallet.v1.WalletAdminService/ListPayoutQueue``."""
        return self._client.call(self.SERVICE, "ListPayoutQueue", body or {})

    def get_payout_request(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.wallet.v1.WalletAdminService/GetPayoutRequest``."""
        return self._client.call(self.SERVICE, "GetPayoutRequest", body or {})

    def approve_payout(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.wallet.v1.WalletAdminService/ApprovePayout``."""
        return self._client.call(self.SERVICE, "ApprovePayout", body or {})

    def reject_payout(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.wallet.v1.WalletAdminService/RejectPayout``."""
        return self._client.call(self.SERVICE, "RejectPayout", body or {})

    def mark_payout_paid(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.wallet.v1.WalletAdminService/MarkPayoutPaid``."""
        return self._client.call(self.SERVICE, "MarkPayoutPaid", body or {})

    def get_user_wallet(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.wallet.v1.WalletAdminService/GetUserWallet``."""
        return self._client.call(self.SERVICE, "GetUserWallet", body or {})

    def list_user_ledger_entries(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.wallet.v1.WalletAdminService/ListUserLedgerEntries``."""
        return self._client.call(self.SERVICE, "ListUserLedgerEntries", body or {})

    def adjust_balance(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.wallet.v1.WalletAdminService/AdjustBalance``."""
        return self._client.call(self.SERVICE, "AdjustBalance", body or {})

    def list_adjustments(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.wallet.v1.WalletAdminService/ListAdjustments``."""
        return self._client.call(self.SERVICE, "ListAdjustments", body or {})

    def list_all_coin_packages(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.wallet.v1.WalletAdminService/ListAllCoinPackages``."""
        return self._client.call(self.SERVICE, "ListAllCoinPackages", body or {})

    def save_coin_package(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.wallet.v1.WalletAdminService/SaveCoinPackage``."""
        return self._client.call(self.SERVICE, "SaveCoinPackage", body or {})

class WalletService:
    """Host client for ``tokuly.wallet.v1.WalletService``."""

    SERVICE = "tokuly.wallet.v1.WalletService"

    def __init__(self, client: TokulyClient) -> None:
        self._client = client

    def get_balance(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.wallet.v1.WalletService/GetBalance``."""
        return self._client.call(self.SERVICE, "GetBalance", body or {})

    def list_ledger_entries(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.wallet.v1.WalletService/ListLedgerEntries``."""
        return self._client.call(self.SERVICE, "ListLedgerEntries", body or {})

    def list_coin_packages(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.wallet.v1.WalletService/ListCoinPackages``."""
        return self._client.call(self.SERVICE, "ListCoinPackages", body or {})

    def start_purchase(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.wallet.v1.WalletService/StartPurchase``."""
        return self._client.call(self.SERVICE, "StartPurchase", body or {})

    def confirm_purchase(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.wallet.v1.WalletService/ConfirmPurchase``."""
        return self._client.call(self.SERVICE, "ConfirmPurchase", body or {})

    def cancel_purchase(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.wallet.v1.WalletService/CancelPurchase``."""
        return self._client.call(self.SERVICE, "CancelPurchase", body or {})

    def get_purchase(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.wallet.v1.WalletService/GetPurchase``."""
        return self._client.call(self.SERVICE, "GetPurchase", body or {})

    def list_purchases(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.wallet.v1.WalletService/ListPurchases``."""
        return self._client.call(self.SERVICE, "ListPurchases", body or {})

    def get_daily_bonus(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.wallet.v1.WalletService/GetDailyBonus``."""
        return self._client.call(self.SERVICE, "GetDailyBonus", body or {})

    def claim_daily_bonus(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.wallet.v1.WalletService/ClaimDailyBonus``."""
        return self._client.call(self.SERVICE, "ClaimDailyBonus", body or {})

    def get_spending_limit(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.wallet.v1.WalletService/GetSpendingLimit``."""
        return self._client.call(self.SERVICE, "GetSpendingLimit", body or {})

    def set_spending_limit(self, body: dict | None = None) -> dict:
        """Unary RPC ``/tokuly.wallet.v1.WalletService/SetSpendingLimit``."""
        return self._client.call(self.SERVICE, "SetSpendingLimit", body or {})

SERVICES = {
    "tokuly.admin.v1.AnnouncementService": AnnouncementService,
    "tokuly.admin.v1.FeatureFlagService": FeatureFlagService,
    "tokuly.admin.v1.ModerationService": ModerationService,
    "tokuly.admin.v1.ServerSettingsService": ServerSettingsService,
    "tokuly.admin.v1.SystemService": SystemService,
    "tokuly.admin.v1.UserAdminService": UserAdminService,
    "tokuly.ask.v1.AskModerationService": AskModerationService,
    "tokuly.ask.v1.ComplimentService": ComplimentService,
    "tokuly.ask.v1.PromptService": PromptService,
    "tokuly.ask.v1.QuestionBoxService": QuestionBoxService,
    "tokuly.chat.v1.AssistAdminService": AssistAdminService,
    "tokuly.chat.v1.AssistService": AssistService,
    "tokuly.chat.v1.CallService": CallService,
    "tokuly.chat.v1.ConversationService": ConversationService,
    "tokuly.chat.v1.MessageService": MessageService,
    "tokuly.chat.v1.PovService": PovService,
    "tokuly.community.v1.CommunityBoardService": CommunityBoardService,
    "tokuly.community.v1.CommunityDiscoveryService": CommunityDiscoveryService,
    "tokuly.community.v1.CommunityEventService": CommunityEventService,
    "tokuly.community.v1.CommunityModerationService": CommunityModerationService,
    "tokuly.community.v1.CommunityService": CommunityService,
    "tokuly.dev.v1.AppService": AppService,
    "tokuly.dev.v1.AuthorizationService": AuthorizationService,
    "tokuly.dev.v1.BotService": BotService,
    "tokuly.dev.v1.MiniAppReviewService": MiniAppReviewService,
    "tokuly.dev.v1.MiniAppService": MiniAppService,
    "tokuly.dev.v1.ReferenceService": ReferenceService,
    "tokuly.dev.v1.TokenService": TokenService,
    "tokuly.dev.v1.UsageService": UsageService,
    "tokuly.dev.v1.WebhookService": WebhookService,
    "tokuly.emoji.v1.EmojiAdminService": EmojiAdminService,
    "tokuly.emoji.v1.EmojiService": EmojiService,
    "tokuly.emoji.v1.EmojiSubmissionService": EmojiSubmissionService,
    "tokuly.engagement.v1.BookmarkService": BookmarkService,
    "tokuly.engagement.v1.CommentModerationService": CommentModerationService,
    "tokuly.engagement.v1.CommentService": CommentService,
    "tokuly.engagement.v1.EngagementService": EngagementService,
    "tokuly.engagement.v1.ReactionService": ReactionService,
    "tokuly.engagement.v1.ReportService": ReportService,
    "tokuly.federation.v1.FederationAdminService": FederationAdminService,
    "tokuly.federation.v1.FederationService": FederationService,
    "tokuly.feed.v1.ActivityService": ActivityService,
    "tokuly.feed.v1.HomeFeedService": HomeFeedService,
    "tokuly.feed.v1.MapStoryService": MapStoryService,
    "tokuly.feed.v1.NewsAdminService": NewsAdminService,
    "tokuly.feed.v1.NewsService": NewsService,
    "tokuly.feed.v1.RecapService": RecapService,
    "tokuly.geo.v1.FootprintService": FootprintService,
    "tokuly.geo.v1.HistoryService": HistoryService,
    "tokuly.geo.v1.ImportService": ImportService,
    "tokuly.geo.v1.LocationService": LocationService,
    "tokuly.geo.v1.PlaceService": PlaceService,
    "tokuly.geo.v1.SafetyService": SafetyService,
    "tokuly.geo.v1.TripService": TripService,
    "tokuly.identity.v1.AccountService": AccountService,
    "tokuly.identity.v1.AuthService": AuthService,
    "tokuly.identity.v1.ProfileService": ProfileService,
    "tokuly.live.v1.ClipService": ClipService,
    "tokuly.live.v1.LiveAnalyticsService": LiveAnalyticsService,
    "tokuly.live.v1.LiveChatService": LiveChatService,
    "tokuly.live.v1.LiveGiftService": LiveGiftService,
    "tokuly.live.v1.LivePollService": LivePollService,
    "tokuly.live.v1.LiveStreamService": LiveStreamService,
    "tokuly.live.v1.OverlayService": OverlayService,
    "tokuly.media.v1.MediaService": MediaService,
    "tokuly.moments.v1.MomentAdminService": MomentAdminService,
    "tokuly.moments.v1.MomentReactionService": MomentReactionService,
    "tokuly.moments.v1.MomentService": MomentService,
    "tokuly.notes.v1.AntennaService": AntennaService,
    "tokuly.notes.v1.ClipService": tokuly_notes_v1_ClipService,
    "tokuly.notes.v1.NoteChannelService": NoteChannelService,
    "tokuly.notes.v1.NoteDraftService": NoteDraftService,
    "tokuly.notes.v1.NoteListService": NoteListService,
    "tokuly.notes.v1.NoteMuteService": NoteMuteService,
    "tokuly.notes.v1.NoteService": NoteService,
    "tokuly.notes.v1.StoryService": StoryService,
    "tokuly.notify.v1.InboxService": InboxService,
    "tokuly.notify.v1.PreferencesService": PreferencesService,
    "tokuly.notify.v1.PushService": PushService,
    "tokuly.plans.v1.AnniversaryService": AnniversaryService,
    "tokuly.plans.v1.CalendarService": CalendarService,
    "tokuly.plans.v1.FreeService": FreeService,
    "tokuly.plans.v1.PlanService": PlanService,
    "tokuly.plans.v1.PollService": PollService,
    "tokuly.quest.v1.BadgeService": BadgeService,
    "tokuly.quest.v1.LeaderboardService": LeaderboardService,
    "tokuly.quest.v1.MissionService": MissionService,
    "tokuly.quest.v1.QuestAdminService": QuestAdminService,
    "tokuly.quest.v1.QuestService": QuestService,
    "tokuly.quest.v1.StreakService": StreakService,
    "tokuly.realtime.v1.RealtimeService": RealtimeService,
    "tokuly.school.v1.AssignmentService": AssignmentService,
    "tokuly.school.v1.ExamService": ExamService,
    "tokuly.school.v1.SchoolService": SchoolService,
    "tokuly.school.v1.StudyRoomService": StudyRoomService,
    "tokuly.school.v1.StudyService": StudyService,
    "tokuly.school.v1.TimetableService": TimetableService,
    "tokuly.search.v1.SearchAdminService": SearchAdminService,
    "tokuly.search.v1.SearchService": SearchService,
    "tokuly.shorts.v1.ShortAnalyticsService": ShortAnalyticsService,
    "tokuly.shorts.v1.ShortDiscoveryService": ShortDiscoveryService,
    "tokuly.shorts.v1.ShortFeedService": ShortFeedService,
    "tokuly.shorts.v1.ShortService": ShortService,
    "tokuly.social.v1.CircleService": CircleService,
    "tokuly.social.v1.FollowService": FollowService,
    "tokuly.social.v1.FriendService": FriendService,
    "tokuly.social.v1.InteractionService": InteractionService,
    "tokuly.spaces.v1.HangoutService": HangoutService,
    "tokuly.spaces.v1.SpaceService": SpaceService,
    "tokuly.stamp.v1.StampLibraryService": StampLibraryService,
    "tokuly.stamp.v1.StampReviewService": StampReviewService,
    "tokuly.stamp.v1.StampStoreService": StampStoreService,
    "tokuly.stamp.v1.StampStudioService": StampStudioService,
    "tokuly.video.v1.ChannelService": ChannelService,
    "tokuly.video.v1.PlaybackService": PlaybackService,
    "tokuly.video.v1.PlaylistService": PlaylistService,
    "tokuly.video.v1.StudioAnalyticsService": StudioAnalyticsService,
    "tokuly.video.v1.VideoFeedService": VideoFeedService,
    "tokuly.video.v1.VideoService": VideoService,
    "tokuly.video.v1.WatchPartyService": WatchPartyService,
    "tokuly.wallet.v1.EarningsService": EarningsService,
    "tokuly.wallet.v1.WalletAdminService": WalletAdminService,
    "tokuly.wallet.v1.WalletService": WalletService,
}

METHOD_COUNT = 1156
