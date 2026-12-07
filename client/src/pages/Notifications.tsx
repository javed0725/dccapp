import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Bell, UserPlus, Wallet, FileCheck, CheckCheck, Banknote, RefreshCw, RotateCcw, Undo2, ChevronDown, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatDistanceToNow, format } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import { MobileNav } from "@/components/Navigation";
import type { Notification } from "@shared/schema";
import { RecentAdmissions } from "@/components/RecentAdmissions";
import { NotificationHoldTarget } from "@/components/NotificationHoldTarget";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";

type PaymentDetail = {
  id: number;
  studentName: string;
  batchName: string;
  month: string;
  amount: number;
  date: string;
};

function TeacherPaymentDetails({ userId, enabled }: { userId: number; enabled: boolean }) {
  const { data, isLoading } = useQuery<PaymentDetail[]>({
    queryKey: ["/api/collections", userId, "details"],
    enabled,
    queryFn: async () => {
      const res = await apiRequest("GET", `/api/collections/${userId}/details`);
      return res.json();
    },
  });

  if (!enabled) return null;

  return (
    <div className="border-t border-blue-100 dark:border-blue-900/50 pt-2 mt-1">
      {isLoading ? (
        <p className="text-[10px] text-muted-foreground text-center py-2">Loading...</p>
      ) : !data || data.length === 0 ? (
        <p className="text-[10px] text-muted-foreground text-center py-2">No payments yet.</p>
      ) : (
        <div className="max-h-40 overflow-y-auto space-y-1 pr-0.5">
          {data.map((item) => (
            <div key={item.id} className="flex items-start justify-between gap-1.5 text-[10px] py-1 border-b border-slate-100 dark:border-slate-700 last:border-0">
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-foreground truncate leading-tight">{item.studentName}</p>
                <p className="text-muted-foreground leading-tight">{item.batchName} · {item.month}</p>
              </div>
              <div className="text-right shrink-0">
                <p className="font-bold text-emerald-600">+৳{item.amount.toLocaleString()}</p>
                <p className="text-muted-foreground">{format(new Date(item.date), "dd MMM")}</p>
              </div>
            </div>
          ))}
        </div>
      )}
      {data && data.length > 0 && (
        <p className="text-[9px] text-muted-foreground text-right mt-1">{data.length} payment{data.length !== 1 ? "s" : ""}</p>
      )}
    </div>
  );
}

const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];

const TYPE_CONFIG = {
  admission: {
    label: "Admission",
    icon: UserPlus,
    bg: "bg-green-50 dark:bg-green-900/30 border-green-200 dark:border-green-800",
    iconBg: "bg-green-100 dark:bg-green-800/50",
    iconColor: "text-green-600 dark:text-green-400",
    badge: "bg-green-100 dark:bg-green-800/60 text-green-700 dark:text-green-300",
    dot: "bg-green-500",
  },
  payment: {
    label: "Payment",
    icon: Wallet,
    bg: "bg-blue-50 dark:bg-blue-900/30 border-blue-200 dark:border-blue-800",
    iconBg: "bg-blue-100 dark:bg-blue-800/50",
    iconColor: "text-blue-600 dark:text-blue-400",
    badge: "bg-blue-100 dark:bg-blue-800/60 text-blue-700 dark:text-blue-300",
    dot: "bg-blue-500",
  },
  result: {
    label: "Result",
    icon: FileCheck,
    bg: "bg-orange-50 dark:bg-orange-900/30 border-orange-200 dark:border-orange-800",
    iconBg: "bg-orange-100 dark:bg-orange-800/50",
    iconColor: "text-orange-600 dark:text-orange-400",
    badge: "bg-orange-100 dark:bg-orange-800/60 text-orange-700 dark:text-orange-300",
    dot: "bg-orange-500",
  },
};

type CollectionRow = {
  id: number;
  userId: number;
  runningCollection: number;
  lastResetAt: string | null;
  undoAvailable: boolean;
  user: { id: number; name: string | null; username: string; teacherId: string | null };
};

export function CollectionSummaryPanel() {
  const { toast } = useToast();
  const [expandedUserId, setExpandedUserId] = useState<number | null>(null);

  function toggleDetails(userId: number) {
    setExpandedUserId((prev) => (prev === userId ? null : userId));
  }

  const {
    data: collections = [],
    isLoading,
    refetch,
    isFetching,
  } = useQuery<CollectionRow[]>({
    queryKey: ["/api/collections"],
  });

  const resetMutation = useMutation({
    mutationFn: async ({ userId }: { userId: number }) => {
      const res = await apiRequest("POST", `/api/collections/${userId}/reset`);
      return res.json();
    },
    onSuccess: async (data, { userId }) => {
      queryClient.invalidateQueries({ queryKey: ["/api/collections"] });
      queryClient.invalidateQueries({ queryKey: ["/api/deposits"] });
      queryClient.invalidateQueries({ queryKey: ["/api/collections", userId, "details"] });
      const depositAmount = data?.deposit?.amount;
      const depositMonth = data?.deposit?.month;
      toast({
        title: "Collection cleared",
        description: depositAmount
          ? `৳${depositAmount.toLocaleString()} handed over and added to the ${depositMonth} balance.`
          : "The teacher's pending collection was reset.",
      });
    },
    onError: (err: Error) => {
      toast({ title: "Reset failed", description: err.message, variant: "destructive" });
    },
  });

  const undoMutation = useMutation({
    mutationFn: async ({ userId }: { userId: number }) => {
      const res = await apiRequest("POST", `/api/collections/${userId}/undo`);
      return res.json();
    },
    onSuccess: async (data, { userId }) => {
      queryClient.invalidateQueries({ queryKey: ["/api/collections"] });
      queryClient.invalidateQueries({ queryKey: ["/api/deposits"] });
      queryClient.invalidateQueries({ queryKey: ["/api/collections", userId, "details"] });
      setExpandedUserId(userId);
      toast({
        title: "Collection restored",
        description: `৳${Number(data?.restoredAmount ?? 0).toLocaleString()} returned to the teacher's pending cash.`,
      });
    },
    onError: (err: Error) => {
      queryClient.invalidateQueries({ queryKey: ["/api/collections"] });
      toast({ title: "Undo failed", description: err.message, variant: "destructive" });
    },
  });

  const total = collections.reduce((sum, c) => sum + c.runningCollection, 0);

  return (
    <div className="space-y-4" data-testid="panel-collection-summary">
      {/* Header row */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-100 dark:bg-blue-900/40 flex items-center justify-center">
            <Banknote className="w-5 h-5 text-blue-600 dark:text-blue-400" />
          </div>
          <div>
            <h2 className="text-xl font-black text-blue-700 uppercase tracking-tight">
              Daily Collection Summary
            </h2>
            <p className="text-xs text-muted-foreground">
              Cash collected by each teacher since last hand-over
            </p>
          </div>
        </div>
        <Button
          size="sm"
          variant="outline"
          onClick={() => refetch()}
          disabled={isFetching}
          data-testid="button-refresh-collections"
          className="flex items-center gap-2 rounded-xl text-xs font-bold border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/30"
        >
          <RefreshCw className={`w-4 h-4 ${isFetching ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </div>

      {/* Total banner */}
      {collections.length > 0 && (
        <div className="rounded-2xl bg-gradient-to-r from-blue-600 to-blue-500 p-4 flex items-center justify-between shadow-md"
          data-testid="banner-total-collection"
        >
          <div>
            <p className="text-blue-100 text-xs font-medium uppercase tracking-wide">Total Pending Cash</p>
            <p className="text-white text-2xl font-black" data-testid="text-total-collection">
              ৳{total.toLocaleString()}
            </p>
          </div>
          <Banknote className="w-8 h-8 text-white/40" />
        </div>
      )}

      {/* Per-teacher cards */}
      {isLoading ? (
        <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-24 rounded-xl bg-muted animate-pulse" />
          ))}
        </div>
      ) : collections.length === 0 ? (
        <div className="rounded-xl border border-blue-100 dark:border-blue-900/50 bg-blue-50 dark:bg-blue-900/20 p-6 text-center text-blue-400 dark:text-blue-500">
          <Banknote className="w-7 h-7 mx-auto mb-2 opacity-40" />
          <p className="text-sm font-medium">No collection data yet</p>
          <p className="text-xs mt-1">Balances appear here as teachers record payments.</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2 items-stretch">
          {collections.map((col) => {
            const displayName = col.user?.name || col.user?.username || `Teacher #${col.userId}`;
            return (
              <div
                key={col.userId}
                data-testid={`card-collection-${col.userId}`}
                className="rounded-xl border border-blue-100 dark:border-blue-900/50 bg-white dark:bg-slate-900 shadow-sm p-3 flex flex-col justify-between gap-2 h-full"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-blue-100 dark:bg-blue-900/40 flex items-center justify-center shrink-0">
                    <span className="text-blue-700 dark:text-blue-400 font-black text-sm">
                      {displayName.charAt(0).toUpperCase()}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-foreground truncate text-xs leading-tight" data-testid={`text-teacher-name-${col.userId}`}>
                      {displayName}
                    </p>
                    {col.user?.teacherId && (
                      <p className="text-[10px] text-muted-foreground leading-tight">ID: {col.user.teacherId}</p>
                    )}
                  </div>
                </div>

                <div>
                  <p className="text-[10px] text-muted-foreground uppercase tracking-wide font-semibold mb-0.5">Pending Cash</p>
                  <p
                    className={`text-lg font-black leading-none ${col.runningCollection === 0 ? "text-muted-foreground" : "text-blue-600"}`}
                    data-testid={`text-collection-amount-${col.userId}`}
                  >
                    ৳{col.runningCollection.toLocaleString()}
                  </p>
                  {/* View Collected Payments toggle */}
                  <button
                    onClick={() => toggleDetails(col.userId)}
                    className="mt-1.5 flex items-center gap-0.5 text-[10px] font-semibold text-blue-500 hover:text-blue-700 transition-colors"
                    data-testid={`button-toggle-details-${col.userId}`}
                  >
                    <ChevronDown className={`w-3 h-3 transition-transform duration-200 ${expandedUserId === col.userId ? "rotate-180" : ""}`} />
                    {expandedUserId === col.userId ? "Hide" : "View Collected Payments"}
                  </button>
                </div>

                {/* Expandable payment list */}
                <TeacherPaymentDetails userId={col.userId} enabled={expandedUserId === col.userId} />

                <div className="flex items-center justify-between gap-1 pt-1 border-t border-border">
                  <p className="text-[10px] text-muted-foreground leading-tight truncate">
                    {col.lastResetAt
                      ? format(new Date(col.lastResetAt), "dd MMM, h:mm a")
                      : "Never cleared"}
                  </p>
                  <div className="flex items-center gap-1 shrink-0">
                    {col.undoAvailable && (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={undoMutation.isPending || resetMutation.isPending}
                        onClick={() => undoMutation.mutate({ userId: col.userId })}
                        data-testid={`button-undo-collection-${col.userId}`}
                        className="h-7 px-1.5 rounded-md border-amber-300 text-amber-700 hover:bg-amber-50 dark:text-amber-300 dark:hover:bg-amber-950/40"
                        title="Undo the latest hand-over"
                      >
                        <Undo2 className="w-3.5 h-3.5" />
                        <span className="sr-only">Undo</span>
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={col.runningCollection === 0 || resetMutation.isPending || undoMutation.isPending}
                      onClick={() => resetMutation.mutate({ userId: col.userId })}
                      data-testid={`button-reset-collection-${col.userId}`}
                      className="h-7 w-7 p-0 rounded-md border-red-200 text-red-500 hover:bg-red-50 disabled:opacity-40 shrink-0"
                      title="Clear — record hand-over"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

    </div>
  );
}

export default function Notifications() {
  const { toast } = useToast();
  const [visibleCount, setVisibleCount] = useState(12);
  const [deleteTarget, setDeleteTarget] = useState<Notification | null>(null);
  const { data: notifications = [], isLoading, isError, refetch } = useQuery<Notification[]>({
    queryKey: ["/api/notifications"],
  });
  const deleteNotification = useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/notifications/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/notifications"] });
      queryClient.invalidateQueries({ queryKey: ["/api/notifications/unread-count"] });
      setDeleteTarget(null);
      toast({ title: "Notification deleted" });
    },
    onError: (error: Error) => toast({ title: "Could not delete notification", description: error.message, variant: "destructive" }),
  });

  const markAllRead = useMutation({
    mutationFn: () => apiRequest("PATCH", "/api/notifications/read-all"),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/notifications"] });
      queryClient.invalidateQueries({ queryKey: ["/api/notifications/unread-count"] });
    },
  });

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <div className="max-w-2xl mx-auto space-y-8">
      <RecentAdmissions />
      <div className="border-t border-border" />

      {/* ── Notifications ── */}
      <div className="space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
              <Bell className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h1 className="text-xl font-black text-primary uppercase tracking-tight">Notifications</h1>
              <p className="text-xs text-muted-foreground">
                {unreadCount > 0 ? `${unreadCount} unread` : "All caught up"}
              </p>
            </div>
          </div>
          {unreadCount > 0 && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => markAllRead.mutate()}
              disabled={markAllRead.isPending}
              className="flex items-center gap-2 rounded-xl text-xs font-bold"
              data-testid="button-mark-all-read"
            >
              <CheckCheck className="w-4 h-4" />
              Mark all as read
            </Button>
          )}
        </div>

        <p className="text-xs text-muted-foreground">Hold a notification to delete it, or use its trash button.</p>
        {isError ? (
          <div role="alert">Could not load notifications. <Button variant="outline" onClick={() => refetch()}>Retry</Button></div>
        ) : isLoading ? (
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="h-20 rounded-2xl bg-muted animate-pulse" />
            ))}
          </div>
        ) : notifications.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center gap-4">
            <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center">
              <Bell className="w-8 h-8 text-muted-foreground" />
            </div>
            <p className="text-muted-foreground font-medium">No notifications yet</p>
            <p className="text-xs text-muted-foreground max-w-xs">
              Activity such as admissions, payments, and results will appear here.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {notifications.slice(0, visibleCount).map((notif) => {
              const config =
                TYPE_CONFIG[notif.type as keyof typeof TYPE_CONFIG] ?? TYPE_CONFIG.result;
              const Icon = config.icon;
              return (
                <NotificationHoldTarget key={notif.id} onHold={() => setDeleteTarget(notif)}>
                <div
                  data-testid={`notification-item-${notif.id}`}
                  className={`flex items-start gap-4 p-4 rounded-2xl border transition-all ${config.bg} ${
                    !notif.isRead
                      ? "ring-1 ring-inset ring-current/10 shadow-sm"
                      : "opacity-75"
                  }`}
                >
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${config.iconBg}`}
                  >
                    <Icon className={`w-5 h-5 ${config.iconColor}`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2 flex-wrap">
                      <p className="text-sm font-semibold text-foreground leading-snug">
                        {notif.message}
                      </p>
                      {!notif.isRead && (
                        <span
                          className={`w-2 h-2 rounded-full shrink-0 mt-1.5 ${config.dot}`}
                        />
                      )}
                    </div>
                    <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                      <span
                        className={`text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full ${config.badge}`}
                      >
                        {config.label}
                      </span>
                      <span className="text-[11px] text-muted-foreground">
                        {formatDistanceToNow(new Date(notif.createdAt), { addSuffix: true })}
                      </span>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="shrink-0 h-8 w-8 text-muted-foreground hover:text-destructive"
                    aria-label="Delete notification"
                    data-testid={`button-delete-notification-${notif.id}`}
                    onClick={() => setDeleteTarget(notif)}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
                </NotificationHoldTarget>
              );
            })}
            {visibleCount < notifications.length && (
              <Button variant="outline" className="w-full" data-testid="button-show-more-notifications" onClick={() => setVisibleCount((count) => count + 12)}>
                Show More
              </Button>
            )}
          </div>
        )}
      </div>
      <AlertDialog open={deleteTarget !== null} onOpenChange={(open) => { if (!open && !deleteNotification.isPending) setDeleteTarget(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete notification?</AlertDialogTitle>
            <AlertDialogDescription>This permanently deletes this notification only, not its related student, payment, or result.</AlertDialogDescription>
          </AlertDialogHeader>
          <p className="text-sm break-words">{deleteTarget?.message}</p>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteNotification.isPending}>Cancel</AlertDialogCancel>
            <AlertDialogAction disabled={deleteNotification.isPending} className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={(event) => { event.preventDefault(); if (deleteTarget) deleteNotification.mutate(deleteTarget.id); }}>
              {deleteNotification.isPending ? "Deleting…" : "Delete notification"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <MobileNav />
    </div>
  );
}
