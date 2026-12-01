import { formatPercent } from "@tokuly/core/footprints";
import { router } from "expo-router";
import { Footprints } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { Row, Section } from "#/components/page";
import { useTheme } from "#/lib/theme";
import type { ProfileSection } from "#/seams/profile";
import { useFootprintStats } from "./data";

/** A person's footprint summary on their profile, opening their scratch map. Hidden exactly when they hide it. */
function FootprintCard({ userId }: { userId: string }) {
  const { t } = useTranslation("footprints");
  const { colors } = useTheme();
  const stats = useFootprintStats(userId);
  if (!stats.isSuccess || Number(stats.data.totalCellCount) === 0) return null;
  return (
    <Section>
      <Row
        testID="profile-footprints"
        icon={<Footprints size={18} color={colors.ink} />}
        label={t("profile.explored", { percent: formatPercent(stats.data.world?.percent ?? 0) })}
        hint={t("profile.countries", { count: stats.data.countryCount })}
        onPress={() => router.push(`/footprints?user=${encodeURIComponent(userId)}`)}
      />
    </Section>
  );
}

export default [
  {
    id: "footprints",
    slot: "content",
    order: 8,
    Component: ({ user, isSelf }) => (isSelf ? null : <FootprintCard userId={user.id} />),
  },
] satisfies ProfileSection[];
