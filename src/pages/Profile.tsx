import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { collection, query, where, orderBy, getDocs, doc, getDoc, updateDoc, arrayUnion, arrayRemove, onSnapshot } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { useAuth } from '../AuthProvider';
import { Post, User as DbUser } from '../types';
import PostCard from '../components/PostCard';
import { UserPlus, UserCheck, ArrowLeft, Edit3, X, Save, Camera } from 'lucide-react';

export default function Profile() {
  const { uid } = useParams<{ uid?: string }>();
  const navigate = useNavigate();
  const { dbUser, user, logOut, updateDbUser } = useAuth();
  
  const [profileUser, setProfileUser] = useState<DbUser | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  // Edit profile state
  const [isEditing, setIsEditing] = useState(false);
  const [editDisplayName, setEditDisplayName] = useState('');
  const [editUsername, setEditUsername] = useState('');
  const [editPhotoURL, setEditPhotoURL] = useState('');
  const [editUniversity, setEditUniversity] = useState('IILM University');
  const [editCourse, setEditCourse] = useState('');
  const [editSemester, setEditSemester] = useState('');
  const [saving, setSaving] = useState(false);

  const isOwnProfile = !uid || (dbUser && uid === dbUser.uid);

  useEffect(() => {
    if (dbUser && isOwnProfile) {
      setEditDisplayName(dbUser.displayName || '');
      setEditUsername(dbUser.username || '');
      setEditPhotoURL(dbUser.photoURL || '');
      setEditUniversity(dbUser.university || 'IILM University');
      setEditCourse(dbUser.course || '');
      setEditSemester(dbUser.semester || '');
    }
  }, [dbUser, isOwnProfile]);

  useEffect(() => {
    let unsubscribePosts: (() => void) | undefined = undefined;

    async function loadProfile() {
      setLoading(true);
      try {
        let targetUser: DbUser | null = null;
        if (isOwnProfile) {
          targetUser = dbUser;
        } else if (uid) {
          const userDoc = await getDoc(doc(db, 'users', uid));
          if (userDoc.exists()) {
            targetUser = userDoc.data() as DbUser;
          }
        }

        setProfileUser(targetUser);

        if (targetUser) {
          const q = query(
            collection(db, 'posts'),
            where('authorId', '==', targetUser.uid),
            orderBy('createdAt', 'desc')
          );
          unsubscribePosts = onSnapshot(q, (snap) => {
            const list: Post[] = [];
            snap.forEach(docSnap => list.push({ id: docSnap.id, ...docSnap.data() } as Post));
            setPosts(list);
          }, (err) => {
            handleFirestoreError(err, OperationType.LIST, 'posts');
          });
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, 'users');
      } finally {
        setLoading(false);
      }
    }
    loadProfile();

    return () => {
      if (unsubscribePosts) unsubscribePosts();
    };
  }, [uid, dbUser]);

  const handleFollowToggle = async () => {
    if (!user || !dbUser || !profileUser || isOwnProfile) return;
    setActionLoading(true);
    const isFollowing = profileUser.followers?.includes(user.uid);

    try {
      const targetUserRef = doc(db, 'users', profileUser.uid);
      const currentUserRef = doc(db, 'users', user.uid);

      if (isFollowing) {
        await updateDoc(targetUserRef, { followers: arrayRemove(user.uid) });
        await updateDoc(currentUserRef, { following: arrayRemove(profileUser.uid) });
        setProfileUser(prev => prev ? {
          ...prev,
          followers: (prev.followers || []).filter(id => id !== user.uid)
        } : null);
      } else {
        await updateDoc(targetUserRef, { followers: arrayUnion(user.uid) });
        await updateDoc(currentUserRef, { following: arrayUnion(profileUser.uid) });
        setProfileUser(prev => prev ? {
          ...prev,
          followers: [...(prev.followers || []), user.uid]
        } : null);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${profileUser.uid}`);
    } finally {
      setActionLoading(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setEditPhotoURL(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateDbUser({
        displayName: editDisplayName,
        username: editUsername,
        photoURL: editPhotoURL,
        university: editUniversity,
        course: editCourse,
        semester: editSemester,
      });
      setProfileUser(prev => prev ? {
        ...prev,
        displayName: editDisplayName,
        username: editUsername,
        photoURL: editPhotoURL,
        university: editUniversity,
        course: editCourse,
        semester: editSemester,
      } : null);
      setIsEditing(false);
    } catch (error) {
      console.error(error);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="p-12 flex justify-center items-center h-screen">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-red"></div>
      </div>
    );
  }

  if (!profileUser) {
    return (
      <div className="p-12 text-center">
        <p className="text-gray-500 font-medium">User profile not found.</p>
      </div>
    );
  }

  const isFollowing = user && profileUser.followers?.includes(user.uid);
  const followersCount = profileUser.followers?.length || 0;
  const followingCount = profileUser.following?.length || 0;

  return (
    <div className="pb-20">
      <div className="p-6 bg-white border-b border-gray-100">
        {!isOwnProfile && (
          <button
            onClick={() => navigate(-1)}
            className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-4 text-sm font-semibold"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>
        )}

        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold text-gray-900">{isOwnProfile ? 'Profile' : `@${profileUser.username}`}</h1>
          {isOwnProfile ? (
            <div className="flex items-center gap-2">
              <button
                onClick={() => setIsEditing(true)}
                className="flex items-center gap-1.5 text-xs font-bold bg-gray-900 text-white hover:bg-gray-800 px-4 py-2.5 rounded-xl transition-all shadow-sm"
              >
                <Edit3 className="w-3.5 h-3.5" /> Edit Profile
              </button>
              <button onClick={logOut} className="text-xs font-bold text-red-600 hover:bg-red-50 px-4 py-2.5 rounded-xl transition-colors">
                Log Out
              </button>
            </div>
          ) : (
            <button
              onClick={handleFollowToggle}
              disabled={actionLoading}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-sm transition-all shadow-sm ${
                isFollowing
                  ? 'bg-gray-100 text-gray-800 hover:bg-gray-200'
                  : 'bg-brand-blue-dark text-white hover:bg-brand-blue'
              }`}
            >
              {isFollowing ? (
                <>
                  <UserCheck className="w-4 h-4" />
                  <span>Following</span>
                </>
              ) : (
                <>
                  <UserPlus className="w-4 h-4" />
                  <span>Follow</span>
                </>
              )}
            </button>
          )}
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-6">
          <div className="w-24 h-24 rounded-full bg-gray-100 overflow-hidden shrink-0 border-4 border-white shadow-md relative group">
            {profileUser.photoURL ? (
              <img src={profileUser.photoURL} alt={profileUser.displayName} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-gray-400 text-2xl font-medium">
                {profileUser.displayName?.[0]?.toUpperCase()}
              </div>
            )}
            {isOwnProfile && (
              <button
                onClick={() => setIsEditing(true)}
                className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white"
                title="Change Photo"
              >
                <Camera className="w-6 h-6" />
              </button>
            )}
          </div>
          <div className="text-center sm:text-left flex-1">
            <h2 className="text-2xl font-extrabold text-gray-900">{profileUser.displayName}</h2>
            <p className="text-gray-500 font-medium mb-3">@{profileUser.username}</p>
            
            <div className="flex items-center gap-6 justify-center sm:justify-start mb-3 text-sm">
              <div>
                <span className="font-extrabold text-gray-900 mr-1.5">{followersCount}</span>
                <span className="text-gray-500">Followers</span>
              </div>
              <div>
                <span className="font-extrabold text-gray-900 mr-1.5">{followingCount}</span>
                <span className="text-gray-500">Following</span>
              </div>
              <div>
                <span className="font-extrabold text-gray-900 mr-1.5">{posts.length}</span>
                <span className="text-gray-500">Posts</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-sm text-gray-600 justify-center sm:justify-start">
              <span className="bg-gray-100 px-3 py-1 rounded-lg font-medium">{profileUser.university || 'IILM University'}</span>
              {profileUser.course && <span className="bg-gray-100 px-3 py-1 rounded-lg font-medium">{profileUser.course}</span>}
              {profileUser.semester && <span className="bg-gray-100 px-3 py-1 rounded-lg font-medium">Sem {profileUser.semester}</span>}
            </div>
          </div>
        </div>
      </div>
      
      <div className="p-4 bg-gray-50/50 border-b border-gray-100 flex items-center justify-between">
        <h3 className="text-sm font-bold text-gray-700 uppercase tracking-wider">Posts ({posts.length})</h3>
      </div>

      {posts.length === 0 ? (
        <div className="p-12 text-center">
          <p className="text-gray-500 font-medium">No posts shared yet.</p>
        </div>
      ) : (
        <div className="divide-y divide-gray-100">
          {posts.map(post => (
            <PostCard
              key={post.id}
              post={post}
              authorName={profileUser.displayName}
              authorUsername={profileUser.username}
              authorPhoto={profileUser.photoURL}
            />
          ))}
        </div>
      )}

      {/* Edit Profile Modal */}
      {isEditing && (
        <div className="fixed inset-0 z-[100] bg-black/70 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-[28px] max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-gray-100 animate-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto no-scrollbar">
            <div className="flex items-center justify-between mb-6 pb-4 border-b border-gray-100">
              <div>
                <h3 className="text-xl font-extrabold text-gray-900 tracking-tight">Edit Profile</h3>
                <p className="text-xs text-gray-500 mt-0.5">Customize your profile info. Changes sync live across the app.</p>
              </div>
              <button onClick={() => setIsEditing(false)} className="p-2.5 bg-gray-100 hover:bg-gray-200 text-gray-600 rounded-full transition-all">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-5">
              {/* Profile Photo Section */}
              <div className="bg-gray-50/80 p-4 rounded-2xl border border-gray-200/60 flex items-center gap-4">
                <div className="w-16 h-16 rounded-full bg-white overflow-hidden shrink-0 border-2 border-gray-300 shadow-sm relative">
                  {editPhotoURL ? (
                    <img src={editPhotoURL} alt="Preview" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-gray-400 font-bold text-lg">
                      {editDisplayName?.[0]?.toUpperCase() || 'U'}
                    </div>
                  )}
                </div>
                <div className="flex-1">
                  <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2.5 bg-gray-900 hover:bg-gray-800 text-white text-xs font-bold rounded-xl transition-all shadow-sm">
                    <Camera className="w-4 h-4" /> Change Profile Photo
                    <input type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
                  </label>
                  <p className="text-[11px] text-gray-500 mt-1.5 font-medium">Upload a new avatar from your device.</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">Display Name</label>
                  <input
                    type="text"
                    value={editDisplayName}
                    onChange={(e) => setEditDisplayName(e.target.value)}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-2xl text-sm font-semibold text-gray-900 outline-none focus:ring-2 focus:ring-gray-900 transition-all"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">Username</label>
                  <input
                    type="text"
                    value={editUsername}
                    onChange={(e) => setEditUsername(e.target.value)}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-2xl text-sm font-semibold text-gray-900 outline-none focus:ring-2 focus:ring-gray-900 transition-all"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">University</label>
                <input
                  type="text"
                  value={editUniversity}
                  onChange={(e) => setEditUniversity(e.target.value)}
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-2xl text-sm font-semibold text-gray-900 outline-none focus:ring-2 focus:ring-gray-900 transition-all"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">Course / Degree</label>
                  <input
                    type="text"
                    value={editCourse}
                    onChange={(e) => setEditCourse(e.target.value)}
                    placeholder="e.g. B.Tech CSE, MBA"
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-2xl text-sm font-semibold text-gray-900 outline-none focus:ring-2 focus:ring-gray-900 transition-all"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">Semester</label>
                  <input
                    type="text"
                    value={editSemester}
                    onChange={(e) => setEditSemester(e.target.value)}
                    placeholder="e.g. 4th"
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-2xl text-sm font-semibold text-gray-900 outline-none focus:ring-2 focus:ring-gray-900 transition-all"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="px-6 py-3 bg-gray-100 text-gray-700 font-bold rounded-2xl hover:bg-gray-200 text-sm transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-3 bg-gray-900 text-white font-bold rounded-2xl hover:bg-gray-800 text-sm shadow-md inline-flex items-center gap-2 transition-all disabled:opacity-50"
                >
                  <Save className="w-4 h-4" /> {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
