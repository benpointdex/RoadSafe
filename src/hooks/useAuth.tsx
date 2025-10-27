import { createContext, useContext, useEffect, useState } from 'react';
import { 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword, 
  signOut as firebaseSignOut, 
  onAuthStateChanged, 
  updateProfile as updateAuthProfile,
  sendPasswordResetEmail,
  User as FirebaseUser
} from 'firebase/auth';
import { doc, setDoc, getDoc, updateDoc } from 'firebase/firestore';
import { auth, db } from '../firebase';
import { UserData, AuthContextType } from '../types/auth';

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [currentUser, setCurrentUser] = useState<UserData | null>(null);
  const [loading, setLoading] = useState(true);
  const [userData, setUserData] = useState<UserData | null>(null);

  const signUp = async (email: string, password: string, displayName: string) => {
    try {
      const { user } = await createUserWithEmailAndPassword(auth, email, password);
      await updateAuthProfile(user, { displayName });
      
      // Create user document in Firestore
      await setDoc(doc(db, 'users', user.uid), {
        uid: user.uid,
        email: user.email,
        displayName,
        createdAt: new Date().toISOString(),
        role: 'user',
      });
    } catch (error) {
      console.error('Error signing up:', error);
      throw error;
    }
  };

  const signIn = async (email: string, password: string) => {
    try {
      await signInWithEmailAndPassword(auth, email, password);
    } catch (error) {
      console.error('Error signing in:', error);
      throw error;
    }
  };

  const signOut = async () => {
    try {
      await firebaseSignOut(auth);
      setUserData(null);
      setCurrentUser(null);
    } catch (error) {
      console.error('Error signing out:', error);
      throw error;
    }
  };

  const resetPassword = async (email: string) => {
    try {
      await sendPasswordResetEmail(auth, email);
    } catch (error) {
      console.error('Error resetting password:', error);
      throw error;
    }
  };

  const updateProfile = async (displayName: string, photoURL?: string) => {
    if (!auth.currentUser) return;
    
    try {
      await updateAuthProfile(auth.currentUser, { displayName, photoURL });
      await updateDoc(doc(db, 'users', auth.currentUser.uid), {
        displayName,
        ...(photoURL && { photoURL }),
      });
      
      setUserData(prev => ({
        ...prev!,
        displayName,
        ...(photoURL && { photoURL }),
      }));
    } catch (error) {
      console.error('Error updating profile:', error);
      throw error;
    }
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        try {
          // Get additional user data from Firestore
          const userDoc = await getDoc(doc(db, 'users', firebaseUser.uid));
          const userData = {
            ...firebaseUser,
            ...userDoc.data(),
          } as UserData;
          
          setCurrentUser(userData);
          setUserData(userData);
        } catch (error) {
          console.error('Error fetching user data:', error);
          setCurrentUser(null);
          setUserData(null);
        }
      } else {
        setCurrentUser(null);
        setUserData(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const value: AuthContextType = {
    currentUser,
    userData,
    loading,
    signIn,
    signUp,
    signOut,
    resetPassword,
    updateProfile,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const useRoleRedirect = () => {
  const { currentUser, loading } = useAuth();
  
  const getRedirectPath = (user = currentUser): string => {
    if (!user) return '/login';
    
    console.log('User role:', user.role);
    
    switch (user.role) {
      case 'admin':
        return '/admin';
      case 'worker':
      case 'mechanic': // Fallback for old accounts
        return '/worker';
      case 'user':
      default:
        return '/dashboard';
    }
  };

  const redirectToRoleDashboard = (navigate: (path: string) => void) => {
    if (!currentUser) {
      navigate('/login');
      return;
    }
    
    const path = getRedirectPath(currentUser);
    console.log('Redirecting to:', path);
    navigate(path);
  };

  return { 
    currentUser, 
    loading, 
    getRedirectPath,
    redirectToRoleDashboard 
  };
};
