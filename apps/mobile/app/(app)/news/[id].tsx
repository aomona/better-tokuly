import { useLocalSearchParams } from "expo-router";
import { ArticleScreen } from "#/features/news/article-screen";

export default function NewsArticle() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <ArticleScreen key={id} articleId={id} />;
}
