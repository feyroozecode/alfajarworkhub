import React, { useState } from 'react';
import { useStore } from '../store';
import { auth, db } from '../firebase';
import { signOut, updateProfile } from 'firebase/auth';
import { doc, updateDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { User, Shield, LogOut, Check, Loader2, UserPlus, Mail } from 'lucide-react';
import { cn } from '../lib/utils';
import { toast } from 'sonner';
import { motion } from 'motion/react';

export default function Settings() {
  const { user, users } = useStore();

  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
  });
  const [savingProfile, setSavingProfile] = useState(false);

  const [inviteEmail, setInviteEmail] = useState('');
  const [invitingUser, setInvitingUser] = useState(false);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !profileForm.name.trim()) return;
    setSavingProfile(true);
    try {
      await updateDoc(doc(db, 'users', user.id), {
        name: profileForm.name.trim(),
        updatedAt: serverTimestamp(),
      });
      // Also update Firebase Auth display name
      if (auth.currentUser) {
        await updateProfile(auth.currentUser, { displayName: profileForm.name.trim() });
      }
      toast.success('Profile updated');
    } catch {
      toast.error('Failed to update profile');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleInviteUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.trim()) return;

    // Check if already exists
    const exists = users.some(u => u.email === inviteEmail.trim());
    if (exists) {
      toast.error('This user already has an account');
      return;
    }

    setInvitingUser(true);
    try {
      // Create a placeholder user doc — they'll fill it in on first Google login
      await setDoc(doc(db, 'invites', inviteEmail.trim()), {
        email: inviteEmail.trim(),
        invitedBy: user?.id,
        invitedAt: serverTimestamp(),
        role: 'MEMBER',
      });
      toast.success(`Invite recorded for ${inviteEmail}. Share the app URL with them.`);
      setInviteEmail('');
    } catch {
      toast.error('Failed to send invite');
    } finally {
      setInvitingUser(false);
    }
  };

  const handleToggleActive = async (targetUser: any) => {
    if (targetUser.id === user?.id) {
      toast.error("You can't deactivate yourself");
      return;
    }
    try {
      await updateDoc(doc(db, 'users', targetUser.id), {
        isActive: !targetUser.isActive,
      });
      toast.success(targetUser.isActive ? 'Member deactivated' : 'Member reactivated');
    } catch {
      toast.error('Failed to update member status');
    }
  };

  const handleChangeRole = async (targetUser: any, newRole: 'ADMIN' | 'MEMBER') => {
    if (targetUser.id === user?.id) {
      toast.error("You can't change your own role");
      return;
    }
    try {
      await updateDoc(doc(db, 'users', targetUser.id), { role: newRole });
      toast.success(`${targetUser.name} is now ${newRole}`);
    } catch {
      toast.error('Failed to update role');
    }
  };

  return (
    <div className="space-y-8 max-w-4xl mx-auto pb-16">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
        <p className="text-sm text-gray-400 mt-0.5">Manage your account and workspace.</p>
      </div>

      {/* ── Profile ── */}
      <div className="industrial-card overflow-hidden">
        <div className="flex items-center gap-3 px-6 py-4 border-b border-line bg-gray-50/50">
          <User size={16} className="text-accent" />
          <h2 className="text-sm font-bold">Your Profile</h2>
        </div>
        <form onSubmit={handleSaveProfile} className="p-6 space-y-4">
          <div className="flex items-center gap-5">
            <div className="w-16 h-16 rounded-2xl bg-accent text-white flex items-center justify-center text-2xl font-bold shadow-sm flex-shrink-0">
              {user?.name?.charAt(0).toUpperCase()}
            </div>
            <div className="flex-1 space-y-1">
              <p className="text-xs text-gray-400">Role: <span className={cn('font-bold', user?.role === 'ADMIN' ? 'text-accent' : 'text-gray-600')}>{user?.role}</span></p>
              <p className="text-xs text-gray-400">{user?.email}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Display Name</label>
              <input
                type="text"
                value={profileForm.name}
                onChange={e => setProfileForm({ ...profileForm, name: e.target.value })}
                className="industrial-input w-full"
                placeholder="Your name"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Email</label>
              <input
                type="email"
                value={user?.email || ''}
                disabled
                className="industrial-input w-full opacity-50 cursor-not-allowed"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={savingProfile || !profileForm.name.trim() || profileForm.name === user?.name}
              className="industrial-btn bg-accent text-white border-accent hover:bg-accent/90 flex items-center gap-2 disabled:opacity-40"
            >
              {savingProfile ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
              Save Changes
            </button>
          </div>
        </form>
      </div>

      {/* ── Admin section ── */}
      {user?.role === 'ADMIN' && (
        <>
          {/* Invite member */}
          <div className="industrial-card overflow-hidden">
            <div className="flex items-center gap-3 px-6 py-4 border-b border-line bg-gray-50/50">
              <UserPlus size={16} className="text-accent" />
              <h2 className="text-sm font-bold">Invite Team Member</h2>
            </div>
            <form onSubmit={handleInviteUser} className="p-6">
              <p className="text-sm text-gray-500 mb-4">
                Members log in with Google. Add their email below to pre-authorize their account.
              </p>
              <div className="flex gap-3">
                <div className="relative flex-1">
                  <Mail size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    type="email"
                    value={inviteEmail}
                    onChange={e => setInviteEmail(e.target.value)}
                    placeholder="colleague@company.com"
                    className="industrial-input w-full pl-9"
                  />
                </div>
                <button
                  type="submit"
                  disabled={invitingUser || !inviteEmail.trim()}
                  className="industrial-btn bg-accent text-white border-accent hover:bg-accent/90 flex items-center gap-2 disabled:opacity-40"
                >
                  {invitingUser ? <Loader2 size={14} className="animate-spin" /> : <UserPlus size={14} />}
                  Invite
                </button>
              </div>
            </form>
          </div>

          {/* Team list */}
          <div className="industrial-card overflow-hidden">
            <div className="flex items-center gap-3 px-6 py-4 border-b border-line bg-gray-50/50">
              <Shield size={16} className="text-accent" />
              <h2 className="text-sm font-bold">Team Members</h2>
              <span className="text-xs text-gray-400 ml-auto">{users.length} members</span>
            </div>

            <div className="divide-y divide-line">
              {users.map(u => (
                <div
                  key={u.id}
                  className={cn(
                    'flex items-center gap-4 px-6 py-4 transition-colors',
                    !u.isActive && 'opacity-50'
                  )}
                >
                  {/* Avatar */}
                  <div className="w-9 h-9 rounded-full bg-accent/10 text-accent flex items-center justify-center text-sm font-bold flex-shrink-0">
                    {u.name?.charAt(0).toUpperCase()}
                  </div>

                  {/* Name + email */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold text-gray-800 truncate">{u.name}</p>
                      {u.id === user.id && (
                        <span className="text-[9px] font-bold bg-accent/10 text-accent px-1.5 py-0.5 rounded-full uppercase">You</span>
                      )}
                    </div>
                    <p className="text-xs text-gray-400 truncate">{u.email}</p>
                  </div>

                  {/* Role selector */}
                  <select
                    value={u.role}
                    disabled={u.id === user.id}
                    onChange={e => handleChangeRole(u, e.target.value as 'ADMIN' | 'MEMBER')}
                    className={cn(
                      'text-xs font-semibold px-2 py-1 rounded-lg border transition-colors cursor-pointer',
                      u.role === 'ADMIN'
                        ? 'bg-accent/5 text-accent border-accent/20'
                        : 'bg-gray-50 text-gray-500 border-gray-200',
                      u.id === user.id && 'cursor-not-allowed opacity-60'
                    )}
                  >
                    <option value="MEMBER">Member</option>
                    <option value="ADMIN">Admin</option>
                  </select>

                  {/* Active status */}
                  <div className="flex items-center gap-2">
                    <div className={cn('w-2 h-2 rounded-full', u.isActive ? 'bg-success' : 'bg-gray-300')} />
                  </div>

                  {/* Toggle active */}
                  {u.id !== user.id && (
                    <button
                      onClick={() => handleToggleActive(u)}
                      className={cn(
                        'text-xs font-semibold px-3 py-1 rounded-lg border transition-all',
                        u.isActive
                          ? 'text-danger border-danger/20 hover:bg-danger hover:text-white'
                          : 'text-success border-success/20 hover:bg-success hover:text-white'
                      )}
                    >
                      {u.isActive ? 'Deactivate' : 'Activate'}
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {/* ── Danger zone ── */}
      <div className="flex items-center justify-between pt-4 border-t border-line">
        <div>
          <p className="text-sm font-semibold text-gray-700">Sign out</p>
          <p className="text-xs text-gray-400">You will be redirected to the login screen.</p>
        </div>
        <button
          onClick={() => signOut(auth)}
          className="industrial-btn flex items-center gap-2 text-danger border-danger/20 hover:bg-danger hover:text-white transition-all"
        >
          <LogOut size={15} /> Sign Out
        </button>
      </div>
    </div>
  );
}
