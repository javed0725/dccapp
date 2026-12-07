import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Pencil } from "lucide-react";
import { batchDetailsSchema } from "@shared/admission";
import type { Batch } from "@/lib/schemas";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";

export function BatchEditor({ batch }: { batch: Batch }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(batch.name);
  const [classCode, setClassCode] = useState(batch.classCode ?? "");
  const [error, setError] = useState("");
  const { toast } = useToast();
  const save = useMutation({
    mutationFn: async () => {
      const result = batchDetailsSchema.safeParse({ name, classCode });
      if (!result.success) throw new Error(result.error.errors[0].message);
      const response = await apiRequest("PATCH", `/api/batches/${batch.id}`, result.data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/batches"] });
      queryClient.invalidateQueries({ queryKey: ["/api/students"] });
      setOpen(false);
      toast({ title: "Batch updated", description: "Existing students and their registration IDs were kept intact." });
    },
    onError: (e: Error) => setError(e.message),
  });
  return (
    <Dialog open={open} onOpenChange={(value) => {
      setOpen(value);
      if (value) { setName(batch.name); setClassCode(batch.classCode ?? ""); setError(""); }
    }}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={`Edit ${batch.name}`}><Pencil className="h-4 w-4" /></Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit batch</DialogTitle>
          <DialogDescription>Renaming keeps all students in this batch. A changed class code applies only to new registrations.</DialogDescription>
        </DialogHeader>
        <form className="space-y-4" onSubmit={(event) => { event.preventDefault(); setError(""); save.mutate(); }}>
          <div className="space-y-2"><Label htmlFor={`batch-name-${batch.id}`}>Batch name</Label>
            <Input id={`batch-name-${batch.id}`} value={name} onChange={(e) => setName(e.target.value)} required maxLength={100} /></div>
          <div className="space-y-2"><Label htmlFor={`batch-code-${batch.id}`}>4-digit Class Code</Label>
            <Input id={`batch-code-${batch.id}`} inputMode="numeric" maxLength={4} pattern="[0-9]{4}" placeholder="e.g. 2031" value={classCode} onChange={(e) => setClassCode(e.target.value)} />
            <p className="text-xs text-muted-foreground">Optional until configured. Codes must be unique. Student serials run from 01 to 99.</p></div>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" disabled={save.isPending} onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={save.isPending}>{save.isPending ? "Saving…" : "Save batch"}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
