import { useQuery } from "@tanstack/react-query";
import { errorReason, live } from "@tokuly/api";
import { liveKeys, liveQueries } from "@tokuly/core/live";
import { videoKeys } from "@tokuly/core/video/keys";
import { channelClient, streamClient } from "#/lib/api";

const { StreamStatus } = live;

/** The signed-in person's channels; streams belong to one of them. */
export function useMyChannels() {
  return useQuery({
    queryKey: videoKeys.myChannels,
    queryFn: async () => (await channelClient().listMyChannels({})).channels,
    staleTime: 60_000,
  });
}

/** A channel's streams, newest first: what is coming and on air, then what is over. */
export function useChannelStreams(channelId: string) {
  return useQuery({
    queryKey: liveKeys.channelStreams(channelId, StreamStatus.UNSPECIFIED),
    queryFn: async ({ signal }) =>
      (await streamClient().listChannelStreams({ channelId, page: { limit: 50 } }, { signal }))
        .streams,
    enabled: channelId !== "",
  });
}

/** A stream page as its owner sees it (`null` once it is gone). Kept current by the room. */
export function useStream(streamId: string) {
  return useQuery({ ...liveQueries.stream(streamClient, streamId), enabled: streamId !== "" });
}

/** Where the ingest details live in the cache. They are secrets: held only while shown. */
export const ingestKey = (streamId: string) => ["live", "ingest", streamId] as const;

/** The stream key and the addresses that carry it, for the owner. */
export function useIngestInfo(streamId: string) {
  return useQuery({
    queryKey: ingestKey(streamId),
    queryFn: async () => (await streamClient().getIngestInfo({ streamId })).ingest ?? null,
    staleTime: 60_000,
    gcTime: 0,
    retry: (count, error) => errorReason(error) === undefined && count < 2,
  });
}
