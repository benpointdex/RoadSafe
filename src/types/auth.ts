import { User } from 'firebase/auth';

export interface UserData extends User {
  // Add any additional user properties here
  role?: 'user' | 'worker' | 'admin' | 'mechanic'; // 'mechanic' for backward compatibility
  phoneNumber?: string | null;
  displayName?: string | null;
  emailVerified: boolean;
  isAnonymous: boolean;
  metadata: {
    creationTime?: string;
    lastSignInTime?: string;
  };
  providerData: any[];
  refreshToken: string;
  tenantId: string | null;
  email: string | null;
  phoneNumber: string | null;
  photoURL: string | null;
  uid: string;
}

export interface AuthContextType {
  currentUser: UserData | null;
  loading: boolean;
  userData: UserData | null;
  // Add any auth methods you need
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, displayName: string) => Promise<void>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  updateProfile: (displayName: string, photoURL?: string) => Promise<void>;
}
