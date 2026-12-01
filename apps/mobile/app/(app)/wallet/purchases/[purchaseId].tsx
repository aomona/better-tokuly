import { useLocalSearchParams } from "expo-router";
import { PurchaseScreen } from "#/features/wallet/purchase-screen";

export default function WalletPurchase() {
  const { purchaseId, proof } = useLocalSearchParams<{ purchaseId: string; proof?: string }>();
  return <PurchaseScreen purchaseId={purchaseId} proof={proof} />;
}
