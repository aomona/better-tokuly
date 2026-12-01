import { useQuery } from "@tanstack/react-query";
import { video } from "@tokuly/api";
import { videoKeys } from "@tokuly/core/video";
import { api } from "#/lib/api";

/** The channels of the signed-in account: a stream is made on one of them (the default one unless told). */
export function useMyChannels() {
  return useQuery({
    queryKey: videoKeys.myChannels,
    queryFn: () => api().service(video.ChannelService).listMyChannels({}),
    staleTime: 60_000,
  });
}
