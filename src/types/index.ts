export type Role = "attendee" | "organizer";

export const USER_ROLE = {
  attendee: "attendee",
  organizer: "organizer",
} as const;

export interface IUser {
  name: string;
  email: string;
  password: string;
  role?: Role | undefined;
}

export type TUUser = Partial<IUser>;

export type TResponse<T> = {
  statusCode: number;
  success: boolean;
  message: string;
  data?: T | null;
  errors?: { field: string; message: string }[];
};

export interface TLogin {
  email: string;
  password: string;
}

export interface IEvent {
  id: number;
  title: string;
  description: string;
  category: string;
  date: Date;
  location: string;
  total_seats: number;
  available_seats: number;
  price: string;
  organizer_id: number;
  created_at: Date;
  updated_at: Date;
}

export interface IBooking {
  id: number;
  event_id: number;
  attendee_id: number;
  tickets_booked: number;
  total_price: string;
  status: "confirmed" | "cancelled";
  created_at: Date;
  updated_at: Date;
}