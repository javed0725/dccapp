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
  if (!isLegacyBijoyText(value)) return null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-sky-500/30 bg-sky-500/5 px-3 py-2">
      <p className="text-xs text-muted-foreground">
        This looks like legacy Bijoy / SutonnyMJ text.
      </p>
      <Button
        type="button"
        size="sm"
        variant="outline"
        onClick={() => onChange(convertLegacyBijoyText(value))}
      >
        <Languages className="mr-2 h-4 w-4" />
        Convert Bijoy to Unicode
      </Button>
    </div>
  );
}
