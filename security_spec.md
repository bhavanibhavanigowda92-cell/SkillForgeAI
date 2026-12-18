# SkillForge AI Security Specification

## 1. Data Invariants
1. **Student-Only Ownership**: Every document in `/students/{uid}` and its subcollections (`/assessments`, `/roadmaps`, `/quizzes`, `/progress`, `/careers`) is owned exclusively by `uid == request.auth.uid`.
2. **No Cross-Student Access**: No authenticated user can read, list, create, update, or delete any document under another student's `{uid}`.
3. **Immutable Identity & Role**: Every `/students/{uid}` record must set `role == 'student'`, `uid == request.auth.uid`, and `createdAt == request.time` on creation; `uid`, `role`, `email`, and `createdAt` cannot be modified on update.
4. **Master Gate**: Subcollection reads and writes require the parent `/students/{uid}` profile document to exist (`exists(/databases/$(database)/documents/students/$(uid))`).
5. **Strict Schema Keys & Sizes**: All writes enforce `hasAll` + `hasOnly` key allowlists, integer bounds, string size caps, and bounded array lengths.

## 2. Adversarial Payloads Blocked
1. Unauthenticated read of `/students/{uid}` -> `PERMISSION_DENIED`
2. Authenticated student A reading student B's `/students/{uidB}` -> `PERMISSION_DENIED`
3. Student A listing `/students` collection -> `PERMISSION_DENIED`
4. Creating `/students/{uid}` with `role: "admin"` or `role: "teacher"` -> `PERMISSION_DENIED`
5. Shadow field injection (`isAdmin: true`, `verifiedOverride: true`) on profile create or update -> `PERMISSION_DENIED`
6. Spoofed `uid` inside payload (`uid: "otherUser"`) -> `PERMISSION_DENIED`
7. Client-forged `createdAt` timestamp not equal to `request.time` -> `PERMISSION_DENIED`
8. Mutating `createdAt`, `uid`, `role`, or `email` during profile update -> `PERMISSION_DENIED`
9. Oversized ID path parameter (>128 chars or invalid characters) -> `PERMISSION_DENIED`
10. Invalid semester (`semester: 0` or `semester: 12`) -> `PERMISSION_DENIED`
11. Creating subcollection assessment/roadmap/quiz before `/students/{uid}` exists -> `PERMISSION_DENIED`
12. Unbounded array (>40 skills or >30 roadmap days) -> `PERMISSION_DENIED`
