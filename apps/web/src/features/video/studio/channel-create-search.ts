import { type CreateSearch, validateCreateSearch } from "@tokuly/core/shorts";

export interface NewChannelSearch extends CreateSearch {
  resume?: "video" | "shorts" | "live";
}

export function validateNewChannelSearch(search: Record<string, unknown>): NewChannelSearch {
  if (search.resume === "shorts") {
    return { resume: "shorts", ...validateCreateSearch(search) };
  }
  return search.resume === "video" || search.resume === "live" ? { resume: search.resume } : {};
}

export function afterChannelCreation({ resume, ...shorts }: NewChannelSearch) {
  switch (resume) {
    case "video":
      return { to: "/studio/upload" } as const;
    case "shorts":
      return { to: "/shorts/new", search: shorts } as const;
    case "live":
      return { to: "/studio/live/new" } as const;
    default:
      return { to: "/studio" } as const;
  }
}
