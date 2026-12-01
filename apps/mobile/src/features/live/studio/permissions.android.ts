import { PermissionsAndroid } from "react-native";

/**
 * Android asks for the camera and the microphone at run time, before the
 * capture opens.
 */
export async function captureAllowed(): Promise<boolean> {
  const { CAMERA, RECORD_AUDIO } = PermissionsAndroid.PERMISSIONS;
  const asked = await PermissionsAndroid.requestMultiple([CAMERA, RECORD_AUDIO]);
  return (
    asked[CAMERA] === PermissionsAndroid.RESULTS.GRANTED &&
    asked[RECORD_AUDIO] === PermissionsAndroid.RESULTS.GRANTED
  );
}
