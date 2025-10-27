import { Timestamp } from 'firebase/firestore';

export type RequestStatus = 
  | 'pending' 
  | 'accepted' 
  | 'declined' 
  | 'en_route' 
  | 'arrived' 
  | 'started' 
  | 'completed' 
  | 'cancelled';

export type UrgencyLevel = 'low' | 'medium' | 'high' | 'emergency';

export interface Location {
  lat: number;
  lng: number;
  address?: string;
}

export interface BaseRequest {
  id: string;
  requestUserId: string;
  customerName: string;
  customerPhone: string;
  vehicleType: string;
  serviceType: string;
  description?: string;
  location: Location;
  coordinates: [number, number];
  distance: string;
  urgency: UrgencyLevel;
  estimatedPay: string;
  status: RequestStatus;
  createdAt: Timestamp | Date;
  updatedAt: Timestamp | Date;
  assignedTo?: string;
  declinedBy?: string;
}

export interface ServiceRequest extends Omit<BaseRequest, 'status'> {
  status: 'pending' | 'declined' | 'cancelled';
}

export interface AcceptedJob extends Omit<BaseRequest, 'status'> {
  status: 'accepted' | 'en_route' | 'arrived' | 'started' | 'completed';
  acceptedAt: Timestamp | Date;
  completedAt?: Timestamp | Date;
  mechanicId: string;
}

export interface PendingRequest extends Omit<BaseRequest, 'status'> {
  status: 'accepted' | 'en_route' | 'arrived' | 'started';
  acceptedAt: Timestamp | Date;
  mechanicId: string;
}

export interface CompletedJob {
  id: string;
  requestId: string;
  customerName: string;
  customerPhone: string;
  vehicleType: string;
  serviceType: string;
  location: string;
  coordinates: [number, number];
  estimatedPay: string;
  acceptedAt: Date;
  completedAt: Date;
  workerId: string;
  status: 'completed' | 'cancelled';
}

export interface Notification {
  id: string;
  userId: string;
  title: string;
  body: string;
  type: 'request_accepted' | 'request_updated' | 'message' | 'system';
  data?: Record<string, any>;
  read: boolean;
  createdAt: Timestamp | Date;
}

// Helper type to convert Firestore Timestamp to Date
// This is useful when working with Firestore data in the frontend
export type WithId<T> = T & { id: string };
export type TimestampToDate<T> = {
  [K in keyof T]: T[K] extends Timestamp ? Date : T[K] extends object ? TimestampToDate<T[K]> : T[K]
};

// Type guard to check if a value is a Firestore Timestamp
export const isTimestamp = (value: unknown): value is Timestamp => {
  return (
    typeof value === 'object' && 
    value !== null && 
    'toDate' in value && 
    typeof (value as any).toDate === 'function'
  );
};

// Convert Firestore Timestamp to Date in an object
export const convertTimestampsToDates = <T>(obj: T): TimestampToDate<T> => {
  if (obj === null || typeof obj !== 'object') {
    return obj as any;
  }

  if (Array.isArray(obj)) {
    return obj.map(convertTimestampsToDates) as any;
  }

  const result: any = {};
  for (const key in obj) {
    const value = obj[key];
    if (isTimestamp(value)) {
      result[key] = value.toDate();
    } else if (typeof value === 'object' && value !== null) {
      result[key] = convertTimestampsToDates(value);
    } else {
      result[key] = value;
    }
  }
  return result;
};
