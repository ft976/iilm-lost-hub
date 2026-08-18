import React, { createContext, useContext, useEffect, useState } from 'react';
import { User, onAuthStateChanged, signInWithPopup, GoogleAuthProvider, signOut } from 'firebase/auth';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './lib/firebase';
import { User as DbUser } from './types';

interface AuthContextType {
  user: User | null;
  dbUser: DbUser | null;
  loading: boolean;
  signIn: () => Promise<void>;
  logOut: () => Promise<void>;
  updateDbUser: (data: Partial<DbUser>) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [dbUser, setDbUser] = useState<DbUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      try {
        setUser(firebaseUser);
        if (firebaseUser) {
          try {
            const userDocRef = doc(db, 'users', firebaseUser.uid);
            const userDoc = await getDoc(userDocRef);
            if (userDoc.exists()) {
              setDbUser(userDoc.data() as DbUser);
            } else {
              const defaultDbUser: DbUser = {
                uid: firebaseUser.uid,
                displayName: firebaseUser.displayName || 'IILM Student',
                username: firebaseUser.email ? firebaseUser.email.split('@')[0] : `user_${firebaseUser.uid.slice(0,6)}`,
                photoURL: firebaseUser.photoURL || '',
                university: 'IILM University',
                course: '',
                semester: '',
                followers: [],
                following: [],
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              };
              await setDoc(userDocRef, defaultDbUser);
              setDbUser(defaultDbUser);
            }
          } catch (error) {
            console.error("Firestore user profile fetch error, carrying on safely:", error);
            // Gracefully set dbUser as null if Firestore has not initialized yet so user isn't locked out
            setDbUser(null);
          }
        } else {
          setDbUser(null);
        }
      } catch (authErr) {
        console.error("Auth state change error:", authErr);
      } finally {
        setLoading(false);
      }
    });
    return () => unsubscribe();
  }, []);

  const signIn = async () => {
    const provider = new GoogleAuthProvider();
    await signInWithPopup(auth, provider);
  };

  const logOut = async () => {
    await signOut(auth);
  };

  const updateDbUser = async (data: Partial<DbUser>) => {
    if (!user) return;
    try {
      const userRef = doc(db, 'users', user.uid);
      const isNew = !dbUser;
      
      const updatedData = {
        ...(dbUser || {
          uid: user.uid,
          createdAt: serverTimestamp(),
        }),
        email: user.email,
        ...data,
        updatedAt: serverTimestamp(),
      };
      
      await setDoc(userRef, updatedData, { merge: true });
      setDbUser(updatedData as DbUser);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}`);
    }
  };

  return (
    <AuthContext.Provider value={{ user, dbUser, loading, signIn, logOut, updateDbUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
