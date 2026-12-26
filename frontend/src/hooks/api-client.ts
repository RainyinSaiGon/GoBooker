import axios from "axios";
import { useAuthStore } from "@/lib/store/authStore";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001/api/v1";

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

apiClient.interceptors.request.use(
  (config) => {
    const token = useAuthStore.getState().token;
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// An expired session goes back to the sign-in form. A wrong password is also a
// 401, but then there is no token to clear.
apiClient.interceptors.response.use(undefined, (error) => {
  if (axios.isAxiosError(error) && error.response?.status === 401) {
    useAuthStore.getState().logout();
  }
  return Promise.reject(error);
});

/** The message the API sent, or the fallback when it sent none. */
export function errorMessage(error: unknown, fallback: string): string {
  const message: string = (axios.isAxiosError(error) && error.response?.data?.error) || fallback;
  return message[0].toUpperCase() + message.slice(1);
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: string;
  created_at: string;
  updated_at: string;
}

export interface UserInput {
  name: string;
  email: string;
  password?: string;
}

export interface PaginatedUsersResponse {
  users: User[];
  total: number;
  page: number;
  size: number;
  totalPages: number;
}

export interface Concert {
  id: string;
  name: string;
  location: string;
  start_time: string;
  end_time: string;
  total_seats: number;
  available_seats: number;
  version: number;
  created_at: string;
  updated_at: string;
}

export interface ConcertInput {
  name: string;
  location: string;
  start_time: string;
  end_time: string;
  rows: number;
  seats_per_row: number;
}

export interface PaginatedConcertsResponse {
  concerts: Concert[];
  total: number;
  page: number;
  size: number;
  totalPages: number;
}

export interface Seat {
  id: string;
  row: string;
  number: number;
  booked: boolean;
  mine: boolean;
}

export interface Booking {
  id: string;
  concert_id: string;
  concert_name: string;
  location: string;
  start_time: string;
  seat_id: string;
  row: string;
  number: number;
  created_at: string;
}
