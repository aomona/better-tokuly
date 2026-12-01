import { validateCreateSearch } from "@tokuly/core/shorts";
import { useLocalSearchParams } from "expo-router";
import { CreateShortScreen } from "#/features/shorts/create-screen";

/** `?sound=`, `?remix=&kind=` and `?tag=` start the form from something. */
export default function NewShort() {
  return <CreateShortScreen search={validateCreateSearch(useLocalSearchParams())} />;
}
