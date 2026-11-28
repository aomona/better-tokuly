import { type ReactNode, useContext } from "react";
import { View } from "react-native";
import { AccountThemes, StageTheme } from "#/lib/theme";

/**
 * A black stage for video (the shorts feed): everything on it, the empty
 * state and its button included, takes the dark theme, so white controls
 * never end up on the light paper.
 */
export function DarkStage({ children, testID }: { children: ReactNode; testID?: string }) {
  const dark = useContext(AccountThemes).dark;
  return (
    <StageTheme.Provider value={dark}>
      <View testID={testID} className="flex-1 bg-black" style={dark.variables}>
        {children}
      </View>
    </StageTheme.Provider>
  );
}
