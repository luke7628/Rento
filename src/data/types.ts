import type { ChargeType, ISODate, PaymentMethod } from '../domain';

export interface Profile {
  id: string;
  name: string;
  role: 'admin' | 'collector' | 'viewer';
}

export interface Property {
  id: string;
  name: string;
  address: string;
  collect_weekday: number;
  anchor_date: ISODate;
}

export interface Room {
  id: string;
  property_id: string;
  label: string;
  kind: 'room' | 'common';
  floor: number;
  x: number;
  y: number;
  w: number;
  h: number;
  default_rent: number | null;
}

export interface Tenant {
  id: string;
  name: string;
  phone: string;
  requirements: string;
  notes: string;
}

export interface Occupancy {
  id: string;
  tenant_id: string;
  room_id: string;
  move_in: ISODate;
  move_out: ISODate | null;
  rent_fortnight: number;
  bond_weeks: number;
  bond_amount: number;
  bond_lodged: boolean;
  agreed_terms: string;
  notes: string;
}

export interface RentChangeRow {
  id: string;
  occupancy_id: string;
  effective_date: ISODate;
  new_rent: number;
  created_at?: string;
}

export interface ChargeRow {
  id: string;
  occupancy_id: string;
  date: ISODate;
  amount: number;
  type: ChargeType;
  period_start: ISODate | null;
  period_end: ISODate | null;
  note: string;
}

export interface PaymentRow {
  id: string;
  occupancy_id: string;
  amount: number;
  method: PaymentMethod;
  paid_at: ISODate;
  note: string;
  recorded_by?: string;
  recorded_at?: string;
  voided: boolean;
  voided_by: string | null;
  voided_at: string | null;
  deposit_id: string | null;
}

export interface CashDeposit {
  id: string;
  property_id: string;
  amount: number;
  date: ISODate;
}

export interface Tables {
  profile: Profile;
  property: Property;
  room: Room;
  tenant: Tenant;
  occupancy: Occupancy;
  rent_change: RentChangeRow;
  charge: ChargeRow;
  payment: PaymentRow;
  cash_deposit: CashDeposit;
}

export type TableName = keyof Tables;

export const TABLES: TableName[] = [
  'profile',
  'property',
  'room',
  'tenant',
  'occupancy',
  'rent_change',
  'cash_deposit',
  'charge',
  'payment',
];

export type Snapshot = { [K in TableName]: Tables[K][] };

export type Op =
  | { kind: 'insert'; table: TableName; row: { id: string } & Record<string, unknown> }
  | { kind: 'update'; table: TableName; id: string; patch: Record<string, unknown> }
  | { kind: 'delete'; table: TableName; id: string };

export interface OutboxEntry {
  seq?: number;
  op: Op;
  createdAt: string;
}
