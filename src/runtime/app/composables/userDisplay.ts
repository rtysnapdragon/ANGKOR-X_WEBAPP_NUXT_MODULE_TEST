/**
 * Shared presentation helpers for console users (`UserRead`).
 *
 * The backend stores `Status` as an integer (a `USER_STATUSES.ID` foreign key)
 * and ships no label, so the console owns the mapping in exactly one place.
 * Values mirror the seeded statuses: 0 disabled, 1 active, 2 deleted, 4 pending.
 */
export interface UserStatusMeta {
  value: number
  key: string
  cls: string
}

export interface RoleLabelLike {
  Code?: string | null
  Name?: string | null
  NameEn?: string | null
  Label?: string | null
}

export const USER_STATUSES: UserStatusMeta[] = [
  { value: 0, key: "disabled", cls: "is-disabled" },
  { value: 1, key: "active", cls: "is-active" },
  { value: 2, key: "deleted", cls: "is-deleted" },
  { value: 4, key: "pending", cls: "is-pending" },
]

const STATUS_BY_VALUE = new Map<number, UserStatusMeta>(
  USER_STATUSES.map((status) => [status.value, status]),
)

/** i18n key for a status value, falling back to the "unknown" label. */
export function userStatusKey(status: number): string {
  return STATUS_BY_VALUE.get(status)?.key ?? "rtyCms.users.statusUnknown"
}

/** Badge class (`.um-badge.is-*`) for a status value. */
export function userStatusClass(status: number): string {
  return STATUS_BY_VALUE.get(status)?.cls ?? "is-unknown"
}

/** Two-letter monogram for an avatar, e.g. `ADMIN` -> `AD`. */
export function userInitials(name?: string | null): string {
  if (!name) return "?"
  return name.trim().slice(0, 2).toUpperCase()
}

/** Role display name across the legacy `Label` and current `Name`/`NameEn` shapes. */
export function roleLabel(role?: RoleLabelLike | null): string {
  if (!role) return ""
  return role.Name || role.NameEn || role.Label || role.Code || ""
}

/** `2026-06-18T…` -> `18 Jun 2026`; blank/invalid becomes an em dash. */
export function formatUserDate(value?: string | null): string {
  if (!value) return "—"
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return "—"
  return date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "2-digit",
  })
}

/** Like `formatUserDate`, but with the time of day included. */
export function formatUserDateTime(value?: string | null): string {
  if (!value) return "—"
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return "—"
  return date.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  })
}
