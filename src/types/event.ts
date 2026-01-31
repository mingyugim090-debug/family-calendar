import type { Profile } from './user';

export interface CalendarEvent {
  id: string;
  family_id: string;
  created_by: string;
  title: string;
  description: string | null;
  start_time: string;
  end_time: string;
  is_all_day: boolean;
  location: string | null;
  color: string | null;
  notify_before: number | null;
  created_at: string;
  updated_at: string;
}

export type EventWithCreator = CalendarEvent & {
  creator?: Profile;
};

export interface EventFormData {
  title: string;
  description?: string;
  start_time: Date;
  end_time: Date;
  is_all_day: boolean;
  location?: string;
  color?: string;
  notify_before?: number;
}
