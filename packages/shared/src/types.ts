import {
  CHANCHA_TYPES,
  CHANCHA_STATUSES,
  PARTICIPANT_ROLES,
  CONTRIBUTION_STATUSES,
  APORTE_METHODS,
  APORTE_STATUSES,
  GASTO_CATEGORIES,
  NOTIFICATION_TYPES,
} from './constants';

export type ChanchaType = (typeof CHANCHA_TYPES)[number];
export type ChanchaStatus = (typeof CHANCHA_STATUSES)[number];
export type ParticipantRole = (typeof PARTICIPANT_ROLES)[number];
export type ContributionStatus = (typeof CONTRIBUTION_STATUSES)[number];
export type AporteMethod = (typeof APORTE_METHODS)[number];
export type AporteStatus = (typeof APORTE_STATUSES)[number];
export type GastoCategory = (typeof GASTO_CATEGORIES)[number];
export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

export interface User {
  id: string;
  email: string | null;
  phone: string | null;
  name: string | null;
  avatar_url: string | null;
  created_at: string;
}

export interface Chancha {
  id: string;
  name: string;
  description: string | null;
  type: ChanchaType;
  currency: string;
  goal_amount: number | null;
  amount_per_head: number | null;
  status: ChanchaStatus;
  event_date: string | null;
  invite_slug: string;
  created_by: string | null;
  created_at: string;
}

export interface Participant {
  id: string;
  chancha_id: string;
  user_id: string | null;
  display_name: string;
  role: ParticipantRole;
  assigned_amount: number | null;
  contribution_status: ContributionStatus;
  created_at: string;
}

export interface Aporte {
  id: string;
  chancha_id: string;
  participant_id: string;
  amount: number;
  method: AporteMethod | null;
  receipt_url: string | null;
  registered_by: string | null;
  status: AporteStatus;
  note: string | null;
  created_at: string;
}

export interface Gasto {
  id: string;
  chancha_id: string;
  description: string;
  amount: number;
  paid_by: string | null;
  category: GastoCategory | null;
  receipt_url: string | null;
  registered_by: string | null;
  created_at: string;
}

export interface Balance {
  total_collected: number;
  total_spent: number;
  available: number;
  progress_pct: number | null;
  surplus: number;
  deficit: number;
  pending_participants: Participant[];
}
