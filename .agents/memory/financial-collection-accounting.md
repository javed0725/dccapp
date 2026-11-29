---
name: Collection accounting
description: Preserve payment-target months while tracking cash handovers and all-time balance.
---

Keep each tuition payment's selected billing/target month unchanged when cash is handed over. Students may pay prior or running-month dues at month-end, so a handover month must not overwrite the month used by Monthly Overview. Current Balance is global across time: cleared collections and other deposits add to it, and expenses subtract from it. Undoing a handover must reverse only its balance entry and restore the teacher's prior pending collection window.

**Why:** The user specified that month-end payments can apply to a prior or running month and should remain grouped under that month.

**How to apply:** Keep payment-month accounting separate from handover-month accounting; compute the balance across all deposits and expenses, and make clear/undo operations reversible without rewriting payment records.
