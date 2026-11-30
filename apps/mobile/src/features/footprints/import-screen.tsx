import { useMutation, useQueryClient } from "@tanstack/react-query";
import { common, geo, media, type Timestamp, toDate } from "@tokuly/api";
import {
  footprintKeys,
  importFormatKey,
  importKeys,
  importProgress,
  importRunning,
  importStatusKey,
  suggestionsOfImport,
} from "@tokuly/core/footprints";
import { labelMeta, placeKeys } from "@tokuly/core/places";
import * as DocumentPicker from "expo-document-picker";
import { FileUp } from "lucide-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert, Text, View } from "react-native";
import { Button } from "#/components/button";
import { SwitchRow } from "#/components/form-rows";
import { Page, Section } from "#/components/page";
import { useAccountTimeZone } from "#/features/history/data";
import { asAccount, placeClient, useSuggestions } from "#/features/places/data";
import { errorMessage, reasonText } from "#/lib/errors";
import { uploadAndProcess } from "#/lib/upload";
import { importClient, NS, useImports } from "./data";
import { Meter } from "./meter";

/** Suggestions shown per import before "show more". */
const SUGGESTIONS_SHOWN = 10;

/**
 * 「インポート」 in settings (#952), as on the web: a Google Takeout archive,
 * a Google Maps Timeline export or a GPX file picked from the phone,
 * uploaded with progress and read in the background; each import's summary,
 * its sharing switch, its place suggestions to add or drop, and a way to
 * stop or undo it. The rules are `@tokuly/core/footprints`.
 */
export function ImportScreen() {
  const { t } = useTranslation(NS);
  const imports = useImports();
  const list = imports.data ?? [];
  return (
    <Page testID="import-screen">
      <Text className="px-1 text-sm leading-relaxed text-ink-soft">{t("import.lead")}</Text>
      <Bullets
        title={t("import.howTitle")}
        lines={[t("import.how.timeline"), t("import.how.takeout"), t("import.how.gpx")]}
      />
      <Bullets
        title={t("import.privacyTitle")}
        lines={[t("import.privacy.own"), t("import.privacy.deleted"), t("import.privacy.places")]}
      />
      <NewImport running={list.some(importRunning)} />
      <Text className="mt-2 px-1 text-xs font-black tracking-wider text-ink-soft">
        {t("import.historyTitle")}
      </Text>
      {list.length === 0 && !imports.isPending ? (
        <Text className="rounded-card bg-surface p-4 text-sm text-ink-soft">
          {t("import.empty")}
        </Text>
      ) : (
        list.map((item) => <ImportCard key={item.id} item={item} />)
      )}
    </Page>
  );
}

function Bullets({ title, lines }: { title: string; lines: string[] }) {
  return (
    <View className="gap-1.5 rounded-card bg-surface p-4">
      <Text className="font-black text-ink">{title}</Text>
      {lines.map((line) => (
        <Text key={line} className="text-sm leading-relaxed text-ink-soft">
          ・{line}
        </Text>
      ))}
    </View>
  );
}

/** The share switch (off by default), the file, the upload with its progress. */
function NewImport({ running }: { running: boolean }) {
  const { t } = useTranslation(NS);
  const queryClient = useQueryClient();
  const [shared, setShared] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);

  const start = useMutation({
    mutationFn: async (file: DocumentPicker.DocumentPickerAsset) => {
      setProgress(0);
      return asAccount(async () => {
        const asset = await uploadAndProcess(
          { uri: file.uri, name: file.name, type: file.mimeType ?? "" },
          { purpose: media.AssetPurpose.LOCATION_IMPORT, onProgress: setProgress },
        );
        setProgress(1);
        return importClient().startImport({ assetId: asset.id, shared });
      });
    },
    onSuccess: (answer) => {
      if (!answer) return;
      Alert.alert(t("import.started"));
      void queryClient.invalidateQueries({ queryKey: importKeys.all });
    },
    onError: (error) => Alert.alert(errorMessage(error, { namespace: NS })),
    onSettled: () => setProgress(null),
  });
  // Any file: the server tells the format from its content, and phones call GPX files many names.
  const pick = async () => {
    const picked = await DocumentPicker.getDocumentAsync({
      type: "*/*",
      copyToCacheDirectory: true,
    });
    const file = picked.canceled ? undefined : picked.assets[0];
    if (file) start.mutate(file);
  };

  return (
    <Section>
      <SwitchRow
        label={t("import.share")}
        hint={t("import.shareHint")}
        value={shared}
        disabled={start.isPending}
        onChange={setShared}
        testID="import-share"
      />
      <View className="gap-2 p-4 pt-1">
        {progress === null ? (
          <>
            <Button
              icon={<FileUp size={20} color="#ffffff" />}
              disabled={running}
              onPress={() => void pick()}
              testID="import-choose"
            >
              {t("import.choose")}
            </Button>
            <Text className="text-xs text-ink-faint">
              {running ? reasonText("IMPORT_RUNNING") : t("import.chooseHint")}
            </Text>
          </>
        ) : (
          <View className="gap-2" testID="import-upload">
            <Text className="text-sm font-bold text-ink">
              {progress < 1
                ? t("import.uploading", { percent: Math.round(progress * 100) })
                : t("import.starting")}
            </Text>
            <Meter value={progress} label={t("import.uploadLabel")} />
          </View>
        )}
      </View>
    </Section>
  );
}

function ImportCard({ item }: { item: geo.Import }) {
  const { t, i18n } = useTranslation(NS);
  const queryClient = useQueryClient();
  const zone = useAccountTimeZone();
  const day = (at: Timestamp | undefined) =>
    toDate(at)?.toLocaleDateString(i18n.language, {
      timeZone: zone,
      year: "numeric",
      month: "short",
      day: "numeric",
    }) ?? "";
  const running = importRunning(item);
  const completed = item.status === geo.ImportStatus.COMPLETED;
  const formats = [...new Set(item.formats.map(importFormatKey))];
  const refresh = (answer: unknown) => {
    if (!answer) return;
    for (const queryKey of [importKeys.all, footprintKeys.all, placeKeys.all])
      void queryClient.invalidateQueries({ queryKey });
  };
  const fail = (error: Error) => Alert.alert(errorMessage(error, { namespace: NS }));

  const share = useMutation({
    mutationFn: (on: boolean) =>
      asAccount(() => importClient().setImportShared({ importId: item.id, shared: on })),
    onSuccess: refresh,
    onError: fail,
  });
  const cancel = useMutation({
    mutationFn: () => asAccount(() => importClient().cancelImport({ importId: item.id })),
    onSuccess: refresh,
    onError: fail,
  });
  const undo = useMutation({
    mutationFn: () => asAccount(() => importClient().undoImport({ importId: item.id })),
    onSuccess: (answer) => {
      if (answer) Alert.alert(t("import.undone"));
      refresh(answer);
    },
    onError: fail,
  });
  // Stopping drops what was read so far, as the web asks first (#1066): a tap alone does not.
  const confirmCancel = () =>
    Alert.alert(t("import.cancelTitle"), t("import.cancelBody"), [
      { text: t("import.cancelUpload"), style: "cancel" },
      { text: t("import.cancel"), style: "destructive", onPress: () => cancel.mutate() },
    ]);
  const confirmUndo = () =>
    Alert.alert(t("import.undoTitle"), t("import.undoBody"), [
      { text: t("import.cancelUpload"), style: "cancel" },
      { text: t("import.undoConfirm"), style: "destructive", onPress: () => undo.mutate() },
    ]);

  return (
    <View
      className="gap-2 rounded-card bg-surface p-4"
      testID={`import-${importStatusKey(item.status)}`}
    >
      <View className="flex-row items-start gap-2">
        <View className="min-w-0 flex-1">
          <Text className="font-black text-ink" numberOfLines={1}>
            {item.fileName}
          </Text>
          <Text className="text-xs text-ink-faint">
            {[...formats.map((key) => t(`import.formats.${key}`)), day(item.createdAt)]
              .filter(Boolean)
              .join(" ・ ")}
          </Text>
        </View>
        <Text className="rounded-full bg-surface-2 px-2.5 py-0.5 text-xs font-black text-ink">
          {t(`import.status.${importStatusKey(item.status)}`)}
        </Text>
      </View>

      {running && (
        <View className="gap-1.5">
          <Meter value={importProgress(item) ?? 0} label={t("import.progressLabel")} />
          <Text className="text-xs text-ink-soft">
            {t("import.points", { count: Number(item.pointsRead) })}
          </Text>
          <View className="flex-row">
            <Button
              variant="secondary"
              size="sm"
              loading={cancel.isPending}
              onPress={confirmCancel}
              testID="import-cancel"
            >
              {t("import.cancel")}
            </Button>
          </View>
        </View>
      )}

      {item.status === geo.ImportStatus.FAILED && (
        <Text className="text-sm text-danger">
          {reasonText(item.error, { namespace: NS }) ?? reasonText("generic")}
        </Text>
      )}

      {completed && (
        <>
          <Text className="font-black text-ink" testID="import-summary">
            {Number(item.newCellCount) > 0
              ? t("import.summary", {
                  cells: Number(item.newCellCount).toLocaleString(i18n.language),
                  countries: item.newCountryCount,
                  regions: item.newAdmin1Count,
                })
              : t("import.nothingNew")}
          </Text>
          {item.oldestAt && item.newestAt && (
            <Text className="-mt-1 text-xs text-ink-faint">
              {t("import.span", { from: day(item.oldestAt), to: day(item.newestAt) })}
            </Text>
          )}
          <View className="-mx-4">
            <SwitchRow
              label={t("import.share")}
              hint={t("import.shareHint")}
              value={share.isPending ? Boolean(share.variables) : item.shared}
              disabled={share.isPending}
              onChange={(on) => share.mutate(on)}
              testID="import-card-share"
            />
          </View>
          {item.suggestionCount > 0 && <ImportSuggestions importId={item.id} />}
          <View className="flex-row">
            <Button variant="ghost" size="sm" onPress={confirmUndo} testID="import-undo">
              {t("import.undo")}
            </Button>
          </View>
        </>
      )}
    </View>
  );
}

/** The place suggestions of one import: added (as a private place) or dropped, one by one. */
function ImportSuggestions({ importId }: { importId: string }) {
  const { t } = useTranslation(NS);
  const { t: place } = useTranslation("places");
  const queryClient = useQueryClient();
  const [shown, setShown] = useState(SUGGESTIONS_SHOWN);
  const { data } = useSuggestions();
  const suggestions = suggestionsOfImport(data?.suggestions ?? [], importId);
  const nameOf = (suggestion: geo.PlaceSuggestion) =>
    suggestion.suggestedName || place(`labels.${labelMeta(suggestion.suggestedLabel).key}`);
  // The address the export gave, else how often it was visited (a GPX waypoint has neither).
  const detailOf = (suggestion: geo.PlaceSuggestion) =>
    suggestion.address ||
    (suggestion.visitCount > 0
      ? t("import.suggestionVisits", { count: suggestion.visitCount })
      : "");
  const refresh = (answer: unknown) => {
    if (answer) void queryClient.invalidateQueries({ queryKey: placeKeys.all });
  };
  const fail = (error: Error) => Alert.alert(errorMessage(error, { namespace: NS }));

  const accept = useMutation({
    mutationFn: (suggestion: geo.PlaceSuggestion) =>
      asAccount(() =>
        placeClient().createPlace({
          name: nameOf(suggestion),
          label: suggestion.suggestedLabel || geo.PlaceLabel.CUSTOM,
          center: suggestion.center,
          visibility: common.Visibility.PRIVATE,
          suggestionId: suggestion.id,
        }),
      ),
    onSuccess: (answer) => {
      if (answer) Alert.alert(t("import.accepted", { name: answer.place?.name ?? "" }));
      refresh(answer);
    },
    onError: fail,
  });
  const dismiss = useMutation({
    mutationFn: (suggestion: geo.PlaceSuggestion) =>
      asAccount(() => placeClient().dismissPlaceSuggestion({ suggestionId: suggestion.id })),
    onSuccess: refresh,
    onError: fail,
  });

  if (suggestions.length === 0) return null;
  return (
    <View className="gap-2">
      <Text className="text-sm font-black text-ink-soft">
        {t("import.suggestionsTitle", { count: suggestions.length })}
      </Text>
      {suggestions.slice(0, shown).map((suggestion) => (
        <View
          key={suggestion.id}
          className="gap-2 rounded-2xl bg-surface-2 p-3"
          testID="import-suggestion"
        >
          <View className="flex-row items-center gap-3">
            <Text className="text-xl">{labelMeta(suggestion.suggestedLabel).emoji || "📍"}</Text>
            <View className="min-w-0 flex-1">
              <Text className="font-bold text-ink">{nameOf(suggestion)}</Text>
              {detailOf(suggestion) !== "" && (
                <Text className="text-xs text-ink-faint">{detailOf(suggestion)}</Text>
              )}
            </View>
          </View>
          <View className="flex-row justify-end gap-2">
            <Button
              variant="ghost"
              size="sm"
              disabled={dismiss.isPending && dismiss.variables === suggestion}
              onPress={() => dismiss.mutate(suggestion)}
              testID="import-suggestion-dismiss"
            >
              {t("import.dismiss")}
            </Button>
            <Button
              variant="lime"
              size="sm"
              loading={accept.isPending && accept.variables === suggestion}
              onPress={() => accept.mutate(suggestion)}
              testID="import-suggestion-accept"
            >
              {t("import.accept")}
            </Button>
          </View>
        </View>
      ))}
      {suggestions.length > shown && (
        <View className="flex-row">
          <Button variant="ghost" size="sm" onPress={() => setShown(shown + SUGGESTIONS_SHOWN)}>
            {t("import.more")}
          </Button>
        </View>
      )}
    </View>
  );
}
