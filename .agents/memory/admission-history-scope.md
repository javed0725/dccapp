---
name: Admission history scope
description: Product rules separating admission events from the student directory
---

Recent Admissions must start empty at the feature's introduction and show only new admission/re-admission events afterward, including future sessions such as 2027. Do not repopulate it from historical student records.

Re-admitting a selected existing student into another class/session must preserve their existing student ID/profile and history, not create a duplicate directory record. Each admission/re-admission is a separate dated event with admitting staff attribution.

**Why:** The user explicitly requested a clean forward-only admission feed and continuity of student identity across sessions.

**How to apply:** Keep directory/profile edits distinct from admission events. Never backfill the feed from directory membership or treat a re-admission event as a second student.
