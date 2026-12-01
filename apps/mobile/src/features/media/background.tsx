import { useQueryClient } from "@tanstack/react-query";
import { shortKeys } from "@tokuly/core/shorts";
import { storyKeys } from "@tokuly/core/stories";
import { videoKeys } from "@tokuly/core/video";
import { addNetworkStateListener } from "expo-network";
import { useEffect } from "react";
import { AppState } from "react-native";
import { accountsOnDevice } from "#/features/session/account";
import { resumeInterrupted, resumePosts, usePosts } from "./posts";

/**
 * Runs while someone is signed in: posts on their way go on (at start, and
 * whenever the app comes back to the front), and what they became shows up
 * in the lists. They stop before the account leaves (`lifecycle.ts`).
 */
export default function PostsBackground() {
  const queryClient = useQueryClient();

  useEffect(() => {
    const resume = () =>
      void accountsOnDevice()
        .then(resumePosts)
        .catch(() => {});
    resume();
    const appState = AppState.addEventListener("change", (next) => {
      if (next === "active") resume();
    });
    let networkDown = false;
    const network = addNetworkStateListener((state) => {
      if (state.isConnected === false) {
        networkDown = true;
        return;
      }
      if (!networkDown) return;
      networkDown = false;
      resumeInterrupted();
    });
    return () => {
      appState.remove();
      network.remove();
    };
  }, []);

  useEffect(
    () =>
      usePosts.subscribe((state, previous) => {
        for (const post of state.posts) {
          if (post.status !== "done") continue;
          if (previous.posts.find((held) => held.id === post.id)?.status === "done") continue;
          if (post.kind === "story") {
            void queryClient.invalidateQueries({ queryKey: storyKeys.tray });
            void queryClient.invalidateQueries({ queryKey: ["stories", "user"] });
          } else if (post.kind === "video") {
            // The new draft shows in the studio's list, and the channel's count of videos moves.
            void queryClient.invalidateQueries({ queryKey: videoKeys.studio });
            void queryClient.invalidateQueries({ queryKey: videoKeys.channels });
          } else void queryClient.invalidateQueries({ queryKey: shortKeys.lists });
        }
      }),
    [queryClient],
  );

  return null;
}
