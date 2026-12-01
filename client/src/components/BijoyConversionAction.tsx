import { useEffect, useState } from "react";
import { Languages } from "lucide-react";
import { Button } from "@/components/ui/button";
import { convertLegacyBijoyText, isLegacyBijoyText } from "@shared/bijoy-text";

export function BijoyConversionAction({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  const [conversion, setConversion] = useState<{ original: string; converted: string } | null>(null);
  const canUndo = !!conversion && value === conversion.converted;
  const isRestored = !!conversion && value === conversion.original;
  const canConvert = isLegacyBijoyText(value);

  useEffect(() => {
    if (conversion && value !== conversion.original && value !== conversion.converted) {
      setConversion(null);
    }
  }, [conversion, value]);

  if (!canUndo && !canConvert) return null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-sky-500/30 bg-sky-500/5 px-3 py-2">
      <p className="text-xs text-muted-foreground">
        {canUndo
          ? "Converted text. You can restore the original Bijoy text."
          : isRestored
            ? "Original text restored."
            : "Legacy Bijoy / SutonnyMJ text detected."}
      </p>
      {canUndo ? (
        <Button type="button" size="sm" variant="outline" onClick={() => onChange(conversion.original)}>
          Undo conversion
        </Button>
      ) : (
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => {
            const converted = convertLegacyBijoyText(value);
            setConversion({ original: value, converted });
            onChange(converted);
          }}
        >
          <Languages className="mr-2 h-4 w-4" />
          {isRestored ? "Convert again" : "Convert Bijoy to Unicode"}
        </Button>
      )}
    </div>
  );
}
