export function paymentNotificationMessage(input: {
  studentName: string; amount: number; month: string; collectorName?: string | null; recorderName?: string | null;
}) {
  const collectedBy = input.collectorName?.trim() || input.recorderName?.trim() || "Not recorded";
  const recordedBy = input.recorderName?.trim();
  return `Payment of ৳${input.amount} received from ${input.studentName} for ${input.month}. Collected by: ${collectedBy}.${recordedBy && recordedBy !== collectedBy ? ` Recorded by: ${recordedBy}.` : ""}`;
}

export type LegacyPaymentDetail = {
  studentName: string; amount: number; month: string; date: Date | string;
  collectorName: string | null; recorderName: string | null;
};

// Old notifications have no payment ID. Only infer attribution from an exact
// message match near its timestamp, and never guess if collectors disagree.
export function enrichPaymentNotifications<T extends { type: string; message: string; createdAt: Date | string }>(
  notifications: T[], payments: LegacyPaymentDetail[],
): T[] {
  const groups = new Map<string, LegacyPaymentDetail[]>();
  for (const payment of payments) {
    const key = `Payment of ৳${payment.amount} received from ${payment.studentName} for ${payment.month}.`;
    groups.set(key, [...(groups.get(key) || []), payment]);
  }
  return notifications.map((notification) => {
    if (notification.type !== "payment" || notification.message.includes("Collected by:")) return notification;
    const matches = (groups.get(notification.message) || []).filter((payment) =>
      Math.abs(new Date(payment.date).getTime() - new Date(notification.createdAt).getTime()) <= 5 * 60_000);
    const names = new Set(matches.map((payment) => payment.collectorName || payment.recorderName || "Not recorded"));
    const collector = names.size === 1 ? Array.from(names)[0] : "Not recorded";
    return { ...notification, message: `${notification.message} Collected by: ${collector}.` };
  });
}
