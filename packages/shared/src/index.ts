export { parseOsc52, osc52EmptyReply, OSC52_MAX_BYTES } from "./terminal-clipboard.js";
export const roles = ["owner", "admin", "devops", "developer", "auditor"] as const;
export type Role = (typeof roles)[number];

export const hostTypes = ["ssh", "rdp", "vnc", "agent"] as const;
export type HostType = (typeof hostTypes)[number];

/**
 * Host types that name something to connect *to*.
 *
 * An agent host is never typed in, imported, or given an address — it comes
 * into existence when a machine enrols itself and disappears when that device
 * is deleted. Anything that asks a user for a host type wants this, not
 * `HostType`.
 */
export type DialableHostType = Exclude<HostType, "agent">;

/**
 * Host types that give you a shell and a filesystem, as opposed to a screen.
 *
 * `ssh` reaches a server by dialling it; `agent` reaches a personal machine
 * through the tunnel it holds open to us. The console treats them the same
 * everywhere it offers a terminal or a file pane, which is why this predicate
 * exists rather than a `type === "ssh"` check repeated in three places.
 */
export function isShellHost(host: { type: HostType }) {
  return host.type === "ssh" || host.type === "agent";
}

export const environments = ["production", "staging", "development"] as const;
export type Environment = (typeof environments)[number];

export const sessionProtocols = ["ssh", "sftp", "rdp", "vnc", "tunnel"] as const;
export type SessionProtocol = (typeof sessionProtocols)[number];

export const sessionStatuses = ["pending", "active", "closed", "failed"] as const;
export type SessionStatus = (typeof sessionStatuses)[number];

export const billingIntervals = ["monthly", "yearly"] as const;
export type BillingInterval = (typeof billingIntervals)[number];

export const subscriptionStatuses = ["trialing", "active", "past_due", "canceled", "expired"] as const;
export type SubscriptionStatus = (typeof subscriptionStatuses)[number];

/** Per-user theme, synced to the account so it follows the user across devices. */
export interface ThemePreference {
  mode?: "light" | "dark";
  /** Accent preset key (e.g. "violet") or a custom "#rrggbb" hex. */
  accent?: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string | null;
  themePreference?: ThemePreference | null;
  role: Role;
  organizationId: string;
  isPlatformAdmin: boolean;
  emailVerifiedAt?: string;
  authMethods?: Array<"password" | "google">;
  twoFactorEnabled: boolean;
  /** Shareable code behind this user's referral link. */
  referralCode?: string | null;
  createdAt: string;
}

export interface Organization {
  logoUrl?: string | null;
  id: string;
  name: string;
  slug: string;
  createdAt: string;
}

/**
 * One machine that is signed in to an account, as shown in account settings.
 *
 * A *session*, not a token: refresh tokens rotate on every use, so a browser
 * left open for a fortnight is dozens of database rows and exactly one of these.
 * `id` is what the revoke call takes.
 */
export interface AccountSession {
  id: string;
  /** "Chrome on Windows", or "Unknown device" when the client said nothing useful. */
  device: string;
  browser?: string;
  os?: string;
  /** As seen at the last refresh, so a session that moved shows where it is now. */
  ipAddress?: string;
  startedAt: string;
  lastActiveAt: string;
  expiresAt: string;
  /** The session making the request. It cannot be revoked from the list — see the route. */
  current: boolean;
}

export interface Host {
  id: string;
  organizationId: string;
  name: string;
  type: HostType;
  address: string;
  port: number;
  username?: string;
  environment: Environment;
  tags: string[];
  group?: string;
  notes?: string;
  health: "unknown" | "online" | "degraded" | "offline";
  /**
   * The machine the gateway runs on. Opens a shell and browses files without a
   * credential, and cannot be edited or deleted from the console.
   */
  isLocal?: boolean;
  /**
   * A machine running the Onshell Agent. Reached through the tunnel that
   * machine holds open to the gateway, so it needs no credential and no
   * reachable address — see docs/agent.md.
   */
  isAgent?: boolean;
  lastSessionAt?: string;
  /**
   * Pinned by the account reading the list. Personal, not shared — the same host
   * comes back favourited for one member and not for another.
   */
  isFavorite?: boolean;
  /**
   * Sessions opened against this host by the whole organization over the last
   * 30 days: how busy the machine is, not how busy the reader has been. Drives
   * the "most used" ordering and the dashboard's quick-launch list.
   */
  sessionCount?: number;
  createdAt: string;
  updatedAt: string;
}

/** One shell an agent offers, as advertised by the machine itself. */
export interface AgentShellOption {
  token: string;
  label: string;
  default: boolean;
}

/** An enrolled machine, as the console renders it. */
export interface AgentDevice {
  id: string;
  organizationId: string;
  hostId: string;
  name: string;
  platform: string;
  arch: string;
  osVersion?: string;
  agentVersion?: string;
  hostname?: string;
  /** Whether the machine is connected to the gateway right now. */
  online: boolean;
  /** Shells the machine advertised on its current connection. Empty when offline. */
  shells: AgentShellOption[];
  lastSeenAt?: string;
  revokedAt?: string;
  /** Absent once the person who paired the machine has been deleted. */
  enrolledById?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CredentialSummary {
  id: string;
  organizationId: string;
  name: string;
  kind: "password" | "ssh_key" | "rdp_password";
  attachedHostIds: string[];
  rotatedAt?: string;
  lastUsedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface RemoteSession {
  id: string;
  organizationId: string;
  hostId: string;
  userId: string;
  protocol: SessionProtocol;
  status: SessionStatus;
  startedAt: string;
  endedAt?: string;
  gatewaySessionId?: string;
}

export interface AuditLog {
  id: string;
  organizationId: string;
  actorId: string;
  action: string;
  targetType: string;
  targetId?: string;
  ipAddress?: string;
  metadata?: Record<string, unknown>;
  createdAt: string;
}

export interface Snippet {
  id: string;
  organizationId: string;
  ownerId: string;
  name: string;
  command: string;
  sortOrder?: number;
  scope: "personal" | "team" | "host";
  hostId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface TaskItem {
  id: string;
  organizationId: string;
  ownerId: string;
  text: string;
  completed: boolean;
  completedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export const NOTE_COLORS = ["default", "red", "orange", "yellow", "green", "teal", "blue", "purple", "pink", "gray"] as const;
export type NoteColor = (typeof NOTE_COLORS)[number];

export interface NoteItem {
  id: string;
  organizationId: string;
  ownerId: string;
  title: string;
  body: string;
  color: NoteColor;
  pinned: boolean;
  archived: boolean;
  trashed: boolean;
  trashedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface NoteRevision {
  id: string;
  noteId: string;
  actorId: string;
  actorName: string;
  action: "created" | "edited" | "pinned" | "unpinned" | "archived" | "unarchived" | "trashed" | "restored" | "recolored";
  title: string;
  body: string;
  color: NoteColor;
  pinned: boolean;
  archived: boolean;
  trashed: boolean;
  createdAt: string;
}

export interface NoteInput {
  title?: string;
  body?: string;
  color?: NoteColor;
  pinned?: boolean;
  archived?: boolean;
  trashed?: boolean;
}

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  actionUrl?: string;
  publishedAt: string;
  expiresAt?: string;
  read: boolean;
}

export interface Plan {
  id: string;
  code: string;
  name: string;
  description: string;
  priceMonthlyCents: number;
  priceYearlyCents: number;
  currency: string;
  maxUsers?: number;
  maxHosts?: number;
  maxConcurrentSessions?: number;
  auditRetentionDays: number;
  features: string[];
  isActive: boolean;
  displayOrder: number;
}

export interface Subscription {
  id: string;
  organizationId: string;
  planId: string;
  planName: string;
  status: SubscriptionStatus;
  billingInterval: BillingInterval;
  currentPeriodEnd: string;
}

export interface SmtpSettings {
  host: string;
  port: number;
  secure: boolean;
  username?: string;
  fromEmail: string;
  fromName: string;
  enabled: boolean;
  testRecipient?: string;
  updatedAt: string;
}

const privilegedRoles: Role[] = ["owner", "admin", "devops"];

export function canManageUsers(role: Role) {
  return role === "owner" || role === "admin";
}

export function canManageHosts(role: Role) {
  return privilegedRoles.includes(role);
}

export function canOpenSession(role: Role) {
  return role !== "auditor";
}

export function canEditFiles(role: Role) {
  return role === "owner" || role === "admin" || role === "devops";
}

export function canManagePlatform(user: Pick<User, "isPlatformAdmin" | "role">) {
  return user.isPlatformAdmin || user.role === "owner";
}

export const passwordPolicy = {
  minLength: 10,
  requireLowercase: true,
  requireUppercase: true,
  requireDigit: true,
  requireSymbol: true
} as const;

export function validatePassword(password: string): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  if (password.length < passwordPolicy.minLength) {
    errors.push(`Password must be at least ${passwordPolicy.minLength} characters long.`);
  }
  if (passwordPolicy.requireLowercase && !/[a-z]/.test(password)) {
    errors.push("Password must contain at least one lowercase letter.");
  }
  if (passwordPolicy.requireUppercase && !/[A-Z]/.test(password)) {
    errors.push("Password must contain at least one uppercase letter.");
  }
  if (passwordPolicy.requireDigit && !/[0-9]/.test(password)) {
    errors.push("Password must contain at least one digit.");
  }
  if (passwordPolicy.requireSymbol && !/[^a-zA-Z0-9]/.test(password)) {
    errors.push("Password must contain at least one symbol.");
  }

  return { valid: errors.length === 0, errors };
}

export function normalizeSlug(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
