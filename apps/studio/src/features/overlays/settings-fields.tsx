import { live } from "@tokuly/api";
import { boundedNumber } from "@tokuly/core/live";
import { useTranslation } from "react-i18next";
import { CheckRow, Pair, SelectInput, TextInput } from "./fields";

const { GoalKind } = live;

/** The options of a widget, by its kind (the same as the web's configurator). */
export function SettingsFields({
  settings,
  onChange,
}: {
  settings: live.OverlaySettings;
  onChange(next: live.OverlaySettings): void;
}) {
  const { t } = useTranslation("live");
  const widget = settings.widget;
  const put = (next: live.OverlaySettings["widget"]) => onChange({ ...settings, widget: next });

  if (widget.case === "chatBox") {
    const value = widget.value;
    const set = (patch: Partial<live.ChatBoxSettings>) =>
      put({ case: "chatBox", value: { ...value, ...patch } });
    return (
      <>
        <Pair>
          <TextInput
            label={t("overlays.chatBox.maxMessages")}
            type="number"
            min={1}
            max={50}
            value={String(value.maxMessages || 20)}
            onChange={(event) => set({ maxMessages: boundedNumber(event.target.value, 1, 50) })}
          />
          <TextInput
            label={t("overlays.chatBox.fadeSeconds")}
            hint={t("overlays.chatBox.fadeHint")}
            type="number"
            min={0}
            max={600}
            value={String(value.fadeSeconds)}
            onChange={(event) => set({ fadeSeconds: boundedNumber(event.target.value, 0, 600) })}
          />
        </Pair>
        <div className="flex flex-col">
          <CheckRow
            label={t("overlays.chatBox.avatars")}
            checked={!value.hideAvatars}
            onChange={(shown) => set({ hideAvatars: !shown })}
          />
          <CheckRow
            label={t("overlays.chatBox.badges")}
            checked={!value.hideBadges}
            onChange={(shown) => set({ hideBadges: !shown })}
          />
          <CheckRow
            label={t("overlays.chatBox.stamps")}
            checked={!value.hideStamps}
            onChange={(shown) => set({ hideStamps: !shown })}
          />
          <CheckRow
            label={t("overlays.chatBox.gifts")}
            checked={!value.hideGifts}
            onChange={(shown) => set({ hideGifts: !shown })}
          />
        </div>
      </>
    );
  }

  if (widget.case === "alertBox") {
    const value = widget.value;
    const set = (patch: Partial<live.AlertBoxSettings>) =>
      put({ case: "alertBox", value: { ...value, ...patch } });
    return (
      <>
        <div className="flex flex-col">
          <CheckRow
            label={t("overlays.alertBox.gifts")}
            checked={!value.hideGifts}
            onChange={(shown) => set({ hideGifts: !shown })}
          />
          <CheckRow
            label={t("overlays.alertBox.subscribers")}
            checked={!value.hideSubscribers}
            onChange={(shown) => set({ hideSubscribers: !shown })}
          />
          <CheckRow
            label={t("overlays.alertBox.raids")}
            checked={!value.hideRaids}
            onChange={(shown) => set({ hideRaids: !shown })}
          />
        </div>
        <Pair>
          <TextInput
            label={t("overlays.alertBox.minCoins")}
            type="number"
            min={0}
            value={String(value.minGiftCoins)}
            onChange={(event) =>
              set({ minGiftCoins: BigInt(boundedNumber(event.target.value, 0, 100_000)) })
            }
          />
          <TextInput
            label={t("overlays.alertBox.duration")}
            type="number"
            min={2}
            max={30}
            value={String(value.durationSeconds || 6)}
            onChange={(event) => set({ durationSeconds: boundedNumber(event.target.value, 2, 30) })}
          />
        </Pair>
        <TextInput
          label={t("overlays.alertBox.giftTemplate")}
          hint={t("overlays.alertBox.templateHint")}
          maxLength={200}
          value={value.giftTemplate}
          onChange={(event) => set({ giftTemplate: event.target.value })}
        />
        <TextInput
          label={t("overlays.alertBox.subscriberTemplate")}
          maxLength={200}
          value={value.subscriberTemplate}
          onChange={(event) => set({ subscriberTemplate: event.target.value })}
        />
        <TextInput
          label={t("overlays.alertBox.raidTemplate")}
          maxLength={200}
          value={value.raidTemplate}
          onChange={(event) => set({ raidTemplate: event.target.value })}
        />
      </>
    );
  }

  if (widget.case === "goal") {
    const value = widget.value;
    const set = (patch: Partial<live.GoalSettings>) =>
      put({ case: "goal", value: { ...value, ...patch } });
    return (
      <>
        <SelectInput
          label={t("overlays.goal.kind")}
          value={String(value.kind || GoalKind.COINS)}
          onChange={(next) => set({ kind: Number(next) as live.GoalKind })}
          options={[
            { value: String(GoalKind.COINS), label: t("overlays.goal.coins") },
            { value: String(GoalKind.SUBSCRIBERS), label: t("overlays.goal.subscribers") },
          ]}
        />
        <Pair>
          <TextInput
            label={t("overlays.goal.title")}
            maxLength={60}
            value={value.title}
            onChange={(event) => set({ title: event.target.value })}
          />
          <TextInput
            label={t("overlays.goal.target")}
            type="number"
            min={1}
            value={String(value.target)}
            onChange={(event) =>
              set({ target: BigInt(boundedNumber(event.target.value, 1, 1_000_000_000)) })
            }
          />
        </Pair>
        <CheckRow
          label={t("overlays.goal.numbers")}
          checked={!value.hideNumbers}
          onChange={(shown) => set({ hideNumbers: !shown })}
        />
      </>
    );
  }

  if (widget.case === "poll") {
    const value = widget.value;
    const set = (patch: Partial<live.PollWidgetSettings>) =>
      put({ case: "poll", value: { ...value, ...patch } });
    return (
      <div className="flex flex-col">
        <CheckRow
          label={t("overlays.poll.hideWhenIdle")}
          hint={t("overlays.poll.hideWhenIdleHint")}
          checked={value.hideWhenIdle}
          onChange={(hideWhenIdle) => set({ hideWhenIdle })}
        />
        <CheckRow
          label={t("overlays.poll.voteCounts")}
          checked={!value.hideVoteCounts}
          onChange={(shown) => set({ hideVoteCounts: !shown })}
        />
      </div>
    );
  }
  return null;
}
