import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Trash2, UserPlus } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import type { AdmissionEvent } from "@shared/schema";

type Admission = Omit<AdmissionEvent, "admittedAt"> & { admittedAt: string };

const admissionDateFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Dhaka", day: "2-digit", month: "short", year: "numeric",
  hour: "numeric", minute: "2-digit", hourCycle: "h12",
});

export function RecentAdmissions() {
  const { toast } = useToast();
  const [target, setTarget] = useState<Admission | null>(null);
  const [visibleCount, setVisibleCount] = useState(12);
  const { data = [], isLoading, isError, refetch } = useQuery<Admission[]>({ queryKey: ["/api/admission-events"] });
  const admissions = [...data].sort((a, b) =>
    new Date(b.admittedAt).getTime() - new Date(a.admittedAt).getTime() || b.id - a.id);
  const deletion = useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/admission-events/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admission-events"] });
      setTarget(null);
      toast({ title: "Admission event deleted", description: "The student's directory profile and payments are unchanged." });
    },
    onError: (error: Error) => toast({ title: "Could not delete admission", description: error.message, variant: "destructive" }),
  });

  return (
    <section className="space-y-4" aria-labelledby="recent-admissions-heading">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
          <UserPlus className="w-5 h-5 text-green-600" />
        </div>
        <div>
          <h2 id="recent-admissions-heading" className="text-xl font-black text-primary">Recent Admissions</h2>
          <p className="text-xs text-muted-foreground">Latest admissions first · {admissions.length} events</p>
        </div>
      </div>
      {isLoading ? <p className="text-sm text-muted-foreground">Loading admissions…</p> :
        isError ? <div role="alert">Could not load admissions. <Button variant="outline" onClick={() => refetch()}>Retry</Button></div> :
        admissions.length === 0 ? <p className="text-sm text-muted-foreground">No new admissions yet. New admissions and re-admissions will appear here.</p> :
        <div className="space-y-3">
          {admissions.slice(0, visibleCount).map((student) => (
            <article key={student.id} data-testid={`admission-item-${student.id}`} className="rounded-2xl border p-4 flex items-start justify-between gap-3">
              <div className="min-w-0 space-y-1">
                <h3 className="font-bold break-words">{student.studentName}</h3>
                <p className="text-sm">{student.batchName} · {student.kind === "readmission" ? "Re-admission" : "New admission"}</p>
                {student.studentCustomId && <p className="text-xs text-muted-foreground">Registration: {student.studentCustomId}</p>}
                <p className="text-xs text-muted-foreground">
                  {`${admissionDateFormat.format(new Date(student.admittedAt))} (Dhaka)`}
                </p>
                <p className="text-xs text-muted-foreground">Admitted by: {student.admittedByName || "Not recorded"}</p>
              </div>
              <Button variant="ghost" size="icon" className="shrink-0 text-destructive" aria-label={`Delete admission event for ${student.studentName}`} onClick={() => setTarget(student)}>
                <Trash2 className="w-4 h-4" />
              </Button>
            </article>
          ))}
          {visibleCount < admissions.length && <Button variant="outline" className="w-full" onClick={() => setVisibleCount((count) => count + 12)}>Show More Admissions</Button>}
        </div>}
      <AlertDialog open={target !== null} onOpenChange={(open) => { if (!open && !deletion.isPending) setTarget(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete admission event?</AlertDialogTitle>
            <AlertDialogDescription>Remove this admission event for {target?.studentName} from Recent Admissions? This cannot be undone. The student's profile, registration ID, and payment history will not be deleted.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deletion.isPending}>Cancel</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" disabled={deletion.isPending} onClick={(event) => { event.preventDefault(); if (target) deletion.mutate(target.id); }}>
              {deletion.isPending ? "Deleting…" : "Delete event"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
