export const CHANCHA_TYPES = [
  'split_fijo', // everyone pays equal amount
  'meta_libre', // goal amount, contribute freely
  'gasto_corriente', // no goal, track as you go
  'acumulativa', // recurring contributions over time
] as const;

export const CHANCHA_STATUSES = [
  'borrador',
  'activa',
  'cerrada',
  'liquidada',
] as const;

export const PARTICIPANT_ROLES = ['admin', 'member'] as const;

export const CONTRIBUTION_STATUSES = ['pending', 'confirmed', 'verified'] as const;

export const APORTE_METHODS = ['yape', 'plin', 'efectivo', 'transferencia'] as const;

export const APORTE_STATUSES = ['pending', 'confirmed'] as const;

export const GASTO_CATEGORIES = [
  'comida',
  'transporte',
  'local',
  'bebidas',
  'otros',
] as const;

export const NOTIFICATION_TYPES = [
  'invite',
  'reminder',
  'gasto',
  'cierre',
] as const;

export const DEFAULT_CURRENCY = 'PEN';
