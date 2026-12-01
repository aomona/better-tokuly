import { parseNewsParams } from "@tokuly/core/news";
import { useLocalSearchParams } from "expo-router";
import { useMemo } from "react";
import { NewsScreen } from "#/features/news/news-screen";

export default function News() {
  const { order, tag, source, lang } = useLocalSearchParams<{
    order?: string;
    tag?: string;
    source?: string;
    lang?: string;
  }>();
  const params = useMemo(
    () => parseNewsParams({ order, tag, source, lang }),
    [order, tag, source, lang],
  );
  return <NewsScreen params={params} />;
}
