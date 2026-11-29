import { Check, Copy, Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { IconButton } from "#/components/button";
import { copyText } from "#/lib/desktop";

/** A label and a value to paste elsewhere (masked when `secret`), with copy and show. */
export function SecretField({
  label,
  value,
  shown,
  secret,
  testId,
}: {
  label: string;
  value: string;
  /** What is shown while the secret is hidden. */
  shown: string;
  secret?: boolean;
  testId?: string;
}) {
  const { t } = useTranslation("live");
  const [revealed, setRevealed] = useState(false);
  const [copied, setCopied] = useState(false);
  if (!value) return null;
  return (
    <div className="flex flex-col gap-1" data-testid={testId}>
      <span className="text-xs font-black text-ink-soft">{label}</span>
      <div className="flex h-11 items-center gap-1 rounded-control border-2 border-line bg-surface pr-1 pl-3">
        <code
          className={`min-w-0 flex-1 truncate text-sm ${revealed ? "selectable" : ""}`}
          data-testid={testId && `${testId}-value`}
        >
          {secret && !revealed ? shown : value}
        </code>
        {secret && (
          <IconButton
            label={t(revealed ? "secret.hide" : "secret.show", { label })}
            onClick={() => setRevealed(!revealed)}
          >
            {revealed ? <EyeOff /> : <Eye />}
          </IconButton>
        )}
        <IconButton
          label={t("secret.copy", { label })}
          onClick={async () => {
            if (!(await copyText(value))) return;
            setCopied(true);
            toast.success(t("secret.copied", { label }));
            setTimeout(() => setCopied(false), 1500);
          }}
        >
          {copied ? <Check /> : <Copy />}
        </IconButton>
      </div>
    </div>
  );
}
