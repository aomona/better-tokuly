import type { TFunction } from "i18next";
import { Alert } from "react-native";

/**
 * Asks whether a report of something on another server should reach that
 * server's moderators too (`forwardToRemote`); dismissing it answers no.
 */
export function askToForward(t: TFunction<"federation">): Promise<boolean> {
  return new Promise((resolve) =>
    Alert.alert(
      t("report.forwardTitle"),
      t("report.forwardBody"),
      [
        { text: t("report.onlyHere"), style: "cancel", onPress: () => resolve(false) },
        { text: t("report.forward"), onPress: () => resolve(true) },
      ],
      { cancelable: true, onDismiss: () => resolve(false) },
    ),
  );
}
