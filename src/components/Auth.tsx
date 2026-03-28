import { useState } from 'react';
import { signInWithPopup, GoogleAuthProvider } from 'firebase/auth';
import { auth, db } from '../firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { LogIn } from 'lucide-react';

export default function Auth() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async () => {
    setLoading(true);
    setError(null);
    try {
      const provider = new GoogleAuthProvider();
      // Use custom parameters to ensure account selection
      provider.setCustomParameters({ prompt: 'select_account' });
      
      const result = await signInWithPopup(auth, provider);
      const user = result.user;

      if (!user) throw new Error('Authentication failed - no user returned');

      // Check if user exists in Firestore
      const userRef = doc(db, 'users', user.uid);
      const userDoc = await getDoc(userRef);
      
      const userData = {
        email: user.email,
        name: user.displayName || 'Anonymous',
        avatarUrl: user.photoURL,
        role: user.email === 'feyroozecode@gmail.com' ? 'ADMIN' : 'MEMBER',
        isActive: true,
        lastSeenAt: new Date().toISOString(),
      };

      if (!userDoc.exists()) {
        // Create new user profile
        await setDoc(userRef, userData);
      } else {
        // Update last seen
        await setDoc(userRef, {
          lastSeenAt: new Date().toISOString(),
        }, { merge: true });
      }
      
      // Note: App.tsx has an onSnapshot listener that will detect this change
      // and update the global state, triggering the view change.
    } catch (err: any) {
      console.error('Login error:', err);
      // Handle cancelled popup gracefully
      if (err.code === 'auth/popup-closed-by-user') {
        setError('Login cancelled. Please try again.');
      } else {
        setError(err.message || 'An unexpected error occurred during login.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-bg p-4">
      <div className="industrial-card p-12 max-w-md w-full text-center space-y-8">
        <div className="space-y-2">
          <h1 className="text-4xl">ALFAJAR WORKHUB</h1>
          <p className="font-mono text-xs opacity-50 uppercase tracking-widest">Internal Management System v1.0</p>
        </div>

        <div className="py-8 border-y border-line/10">
          <button
            onClick={handleLogin}
            disabled={loading}
            className="industrial-btn flex items-center justify-center gap-3 w-full py-4 text-lg"
          >
            <LogIn size={20} />
            {loading ? 'AUTHENTICATING...' : 'LOGIN WITH GOOGLE'}
          </button>
        </div>

        {error && (
          <div className="font-mono text-[10px] text-danger uppercase">
            Error: {error}
          </div>
        )}

        <div className="font-mono text-[10px] opacity-30 uppercase">
          AlfajarSoft © 2026 / Secure Terminal
        </div>
      </div>
    </div>
  );
}
