/** iOS asks for the camera and the microphone itself, when the capture opens. */
export async function captureAllowed(): Promise<boolean> {
  return true;
}
