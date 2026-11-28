import { Link, useNavigate } from "@tanstack/react-router";
import type { common, geo } from "@tokuly/api";
import { Maximize2 } from "lucide-react";
import { useEffect, useRef } from "react";
import { useTranslation } from "#/lib/use-translation";
import { useLocations } from "#/stores/locations";
import { friendName, useFriendsById, useMapSync } from "./data";
import { fitMapToPoints, MapView, useMap } from "./map-view";
import { FriendMarker, useMapValue } from "./pins";

/** Names show under the pins from this zoom on, as on the map page. */
const NAME_ZOOM = 13;

/**
 * The live map in a deck column: friends' pins kept current the same way as
 * on the map page. A pin opens that friend on the map page.
 */
export function FriendsMapColumn() {
  const { t } = useTranslation("deck");
  useMapSync();
  return (
    <div className="absolute inset-0">
      <MapView>
        <Friends />
      </MapView>
      <Link
        to="/map"
        className="glass sticker-sm pressable absolute top-2 right-2 inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-sm font-black"
      >
        <Maximize2 className="size-4" />
        {t("map.open")}
      </Link>
    </div>
  );
}

function Friends() {
  const map = useMap();
  const navigate = useNavigate();
  const friends = useFriendsById();
  const locations = useLocations((state) => state.friends);
  const showNames = useMapValue((instance) => instance.getZoom() >= NAME_ZOOM, "zoom");
  const visible = Object.values(locations).filter(
    (location): location is geo.FriendLocation & { position: common.LatLng } =>
      location.position !== undefined && friends[location.userId]?.user !== undefined,
  );

  // The first time friends are known, the map moves to show all of them.
  const fitted = useRef(false);
  const points = visible.map((location) => location.position);
  useEffect(() => {
    if (fitted.current || points.length === 0) return;
    fitted.current = true;
    fitMapToPoints(map, points, { maxZoom: 14, padding: 48, animate: false });
  });

  return visible.map((location) => {
    const friend = friends[location.userId];
    const user = friend?.user;
    if (!user) return null;
    return (
      <FriendMarker
        key={location.userId}
        user={user}
        name={friendName(friend, user)}
        location={location}
        focused={false}
        showName={showNames}
        onSelect={() => void navigate({ to: "/map", search: { friend: location.userId } })}
      />
    );
  });
}
