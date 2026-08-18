import React, { useState, useEffect } from 'react';
import { collection, getDocs, deleteDoc, doc, updateDoc, query, orderBy } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { useAuth } from '../AuthProvider';
import { User as DbUser, Post } from '../types';
import { Shield, Users, FileText, Trash2, Edit2, Search, CheckCircle, AlertTriangle, X, Save } from 'lucide-react';

export default function Admin() {
  const { user, dbUser } = useAuth();
  const [usersList, setUsersList] = useState<DbUser[]>([]);
  const [postsList, setPostsList] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'users' | 'posts'>('users');
  const [searchQuery, setSearchQuery] = useState('');

  // Editing post modal state
  const [editingPost, setEditingPost] = useState<Post | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editLocation, setEditLocation] = useState('');
  const [editCategory, setEditCategory] = useState('');

  // Delete user confirmation state
  const [confirmingUser, setConfirmingUser] = useState<DbUser | null>(null);

  const isAdmin = user?.email === 'lnx.rehan97@gmail.com' || dbUser?.email === 'lnx.rehan97@gmail.com';

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-3xl p-8 max-w-md w-full text-center shadow-sm border border-gray-100">
          <div className="w-16 h-16 bg-red-50 text-brand-red rounded-2xl flex items-center justify-center mx-auto mb-4">
            <Shield className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-black text-gray-900 mb-2">Access Denied</h2>
          <p className="text-sm text-gray-500 mb-6">You do not have permission to access the Admin Control Panel. This area is strictly restricted.</p>
          <a href="/" className="inline-block bg-gray-900 text-white font-bold px-6 py-3 rounded-xl hover:bg-gray-800 transition-colors text-sm shadow-md">
            Return to Home
          </a>
        </div>
      </div>
    );
  }

  useEffect(() => {
    async function fetchAdminData() {
      try {
        // Fetch users
        const usersSnap = await getDocs(collection(db, 'users'));
        const usersArr: DbUser[] = [];
        usersSnap.forEach(d => {
          usersArr.push(d.data() as DbUser);
        });
        setUsersList(usersArr);

        // Fetch posts
        const postsQuery = query(collection(db, 'posts'), orderBy('createdAt', 'desc'));
        const postsSnap = await getDocs(postsQuery);
        const postsArr: Post[] = [];
        postsSnap.forEach(d => {
          postsArr.push(d.data() as Post);
        });
        setPostsList(postsArr);
      } catch (error) {
        handleFirestoreError(error, OperationType.LIST, 'admin_data');
      } finally {
        setLoading(false);
      }
    }
    fetchAdminData();
  }, []);

  const handleDeleteUser = (u: DbUser) => {
    setConfirmingUser(u);
  };

  const executeDeleteUser = async () => {
    if (!confirmingUser) return;
    try {
      await deleteDoc(doc(db, 'users', confirmingUser.uid));
      setUsersList(usersList.filter(u => u.uid !== confirmingUser.uid));
      setConfirmingUser(null);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `users/${confirmingUser.uid}`);
    }
  };

  const handleDeletePost = async (postId: string) => {
    if (!window.confirm('Are you sure you want to delete this post?')) return;
    try {
      await deleteDoc(doc(db, 'posts', postId));
      setPostsList(postsList.filter(p => p.id !== postId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `posts/${postId}`);
    }
  };

  const handleOpenEdit = (post: Post) => {
    setEditingPost(post);
    setEditTitle(post.title);
    setEditDescription(post.description);
    setEditLocation(post.location);
    setEditCategory(post.category);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPost) return;
    try {
      const docRef = doc(db, 'posts', editingPost.id);
      await updateDoc(docRef, {
        title: editTitle,
        description: editDescription,
        location: editLocation,
        category: editCategory,
      });

      setPostsList(postsList.map(p => p.id === editingPost.id ? {
        ...p,
        title: editTitle,
        description: editDescription,
        location: editLocation,
        category: editCategory
      } : p));

      setEditingPost(null);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `posts/${editingPost.id}`);
    }
  };

  const filteredUsers = usersList.filter(u => 
    u.displayName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    u.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    u.username?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredPosts = postsList.filter(p =>
    p.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.location?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-gray-50/50 pb-28 sm:pb-24 max-w-7xl mx-auto p-3 sm:p-8 animate-in fade-in duration-300">
      {/* Admin Header */}
      <div className="bg-gradient-to-r from-gray-900 to-gray-800 rounded-2xl sm:rounded-3xl p-5 sm:p-8 shadow-xl text-white mb-6 sm:mb-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 sm:gap-6 relative overflow-hidden">
        <div className="absolute right-0 top-0 translate-x-8 -translate-y-8 w-64 h-64 bg-white/5 rounded-full blur-3xl pointer-events-none"></div>
        <div className="flex items-center gap-3 sm:gap-4 relative z-10">
          <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-white/10 backdrop-blur-md flex items-center justify-center text-red-400 border border-white/10 shadow-inner shrink-0">
            <Shield className="w-6 h-6 sm:w-8 sm:h-8" />
          </div>
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2 py-0.5 rounded-full bg-red-500/20 text-red-300 text-[9px] sm:text-[10px] font-extrabold uppercase tracking-widest border border-red-500/30">Super Admin Mode</span>
            </div>
            <h1 className="text-xl sm:text-3xl font-black tracking-tight">Admin Control Panel</h1>
            <p className="text-[11px] sm:text-xs text-gray-300 font-medium">Complete moderation for registered users, Gmails & posts.</p>
          </div>
        </div>
        <div className="flex items-center gap-2 bg-white/10 backdrop-blur-md px-3.5 py-2 rounded-xl sm:rounded-2xl border border-white/10 relative z-10 w-full sm:w-auto justify-center sm:justify-start">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse shadow-sm shadow-emerald-400/50"></span>
          <span className="text-[11px] sm:text-xs font-bold text-gray-200 truncate max-w-[220px] sm:max-w-none">Admin: {user?.email}</span>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-5 mb-6 sm:mb-8">
        <div className="bg-white p-5 sm:p-6 rounded-2xl sm:rounded-3xl border border-gray-100 shadow-sm flex items-center justify-between group">
          <div>
            <p className="text-[11px] sm:text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Registered Users & Gmails</p>
            <h3 className="text-2xl sm:text-3xl font-black text-gray-900">{usersList.length}</h3>
            <p className="text-[10px] sm:text-[11px] text-emerald-600 font-bold mt-1">Active platform profiles</p>
          </div>
          <div className="w-12 h-12 sm:w-14 sm:h-14 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center shrink-0">
            <Users className="w-6 h-6 sm:w-7 sm:h-7" />
          </div>
        </div>

        <div className="bg-white p-5 sm:p-6 rounded-2xl sm:rounded-3xl border border-gray-100 shadow-sm flex items-center justify-between group">
          <div>
            <p className="text-[11px] sm:text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Total Platform Posts</p>
            <h3 className="text-2xl sm:text-3xl font-black text-gray-900">{postsList.length}</h3>
            <p className="text-[10px] sm:text-[11px] text-brand-red font-bold mt-1">Lost & found items</p>
          </div>
          <div className="w-12 h-12 sm:w-14 sm:h-14 bg-red-50 text-brand-red rounded-2xl flex items-center justify-center shrink-0">
            <FileText className="w-6 h-6 sm:w-7 sm:h-7" />
          </div>
        </div>

        <div className="bg-white p-5 sm:p-6 rounded-2xl sm:rounded-3xl border border-gray-100 shadow-sm flex items-center justify-between group">
          <div>
            <p className="text-[11px] sm:text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Security & Encryption</p>
            <h3 className="text-lg sm:text-xl font-extrabold text-emerald-600 flex items-center gap-1.5 mt-1">
              <CheckCircle className="w-4 h-4 sm:w-5 sm:h-5" /> Secured & Verified
            </h3>
            <p className="text-[10px] sm:text-[11px] text-gray-400 font-medium mt-1">Firestore rules enforced</p>
          </div>
          <div className="w-12 h-12 sm:w-14 sm:h-14 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center shrink-0">
            <Shield className="w-6 h-6 sm:w-7 sm:h-7" />
          </div>
        </div>
      </div>

      {/* Tabs & Search */}
      <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-5 shadow-sm border border-gray-100 mb-6 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex gap-2 w-full">
          <button
            onClick={() => setActiveTab('users')}
            className={`flex-1 px-4 sm:px-6 py-2.5 sm:py-3 rounded-xl sm:rounded-2xl text-[11px] sm:text-xs font-extrabold transition-all shadow-sm ${
              activeTab === 'users' ? 'bg-gray-900 text-white shadow-md' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            Users & Gmails ({usersList.length})
          </button>
          <button
            onClick={() => setActiveTab('posts')}
            className={`flex-1 px-4 sm:px-6 py-2.5 sm:py-3 rounded-xl sm:rounded-2xl text-[11px] sm:text-xs font-extrabold transition-all shadow-sm ${
              activeTab === 'posts' ? 'bg-gray-900 text-white shadow-md' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            All Posts ({postsList.length})
          </button>
        </div>

        <div className="relative w-full sm:w-80">
          <Search className="absolute left-4 top-3.5 w-4 h-4 text-gray-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={activeTab === 'users' ? 'Search users...' : 'Search posts...'}
            className="w-full pl-11 pr-4 py-2.5 sm:py-3 bg-gray-50 border border-gray-200 rounded-xl sm:rounded-2xl focus:ring-2 focus:ring-gray-900 focus:border-transparent outline-none text-xs font-medium transition-all"
          />
        </div>
      </div>

      {loading ? (
        <div className="p-24 flex justify-center">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-brand-red"></div>
        </div>
      ) : activeTab === 'users' ? (
        /* Users Table */
        <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50/75 border-b border-gray-100 text-xs font-bold text-gray-400 uppercase tracking-wider">
                  <th className="p-5">User Profile</th>
                  <th className="p-5">Gmail Account</th>
                  <th className="p-5">Username</th>
                  <th className="p-5">University</th>
                  <th className="p-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-sm">
                {filteredUsers.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-12 text-center text-gray-400 font-medium">No users found matching your search.</td>
                  </tr>
                ) : (
                  filteredUsers.map(u => (
                    <tr key={u.uid} className="hover:bg-gray-50/80 transition-colors group">
                      <td className="p-5 flex items-center gap-3.5">
                        <div className="w-11 h-11 rounded-2xl bg-gray-100 overflow-hidden shrink-0 shadow-sm border border-gray-200">
                          {u.photoURL ? (
                            <img src={u.photoURL} alt={u.displayName} className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center font-bold text-gray-600 bg-gray-200">
                              {u.displayName?.[0]?.toUpperCase() || 'U'}
                            </div>
                          )}
                        </div>
                        <div>
                          <p className="font-bold text-gray-900 group-hover:text-brand-red transition-colors">{u.displayName || 'No Name'}</p>
                          <p className="text-[11px] text-gray-400 font-mono">ID: {u.uid.slice(0, 10)}...</p>
                        </div>
                      </td>
                      <td className="p-5">
                        <span className="px-3 py-1 bg-gray-100 rounded-xl font-mono text-xs text-gray-800 font-medium border border-gray-200">
                          {u.email || 'Not provided'}
                        </span>
                      </td>
                      <td className="p-5 text-gray-600 font-semibold text-xs">@{u.username || 'username'}</td>
                      <td className="p-5 text-gray-600 text-xs font-medium">{u.university || 'IILM University'}</td>
                      <td className="p-5 text-right">
                        <button
                          onClick={() => handleDeleteUser(u)}
                          className="p-2.5 bg-red-50 text-red-600 hover:bg-red-600 hover:text-white rounded-2xl transition-all shadow-sm"
                          title="Delete Account & User"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Posts Table */
        <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50/75 border-b border-gray-100 text-xs font-bold text-gray-400 uppercase tracking-wider">
                  <th className="p-5">Item & Title</th>
                  <th className="p-5">Type</th>
                  <th className="p-5">Category</th>
                  <th className="p-5">Location</th>
                  <th className="p-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-sm">
                {filteredPosts.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-12 text-center text-gray-400 font-medium">No posts found matching your search.</td>
                  </tr>
                ) : (
                  filteredPosts.map(p => (
                    <tr key={p.id} className="hover:bg-gray-50/80 transition-colors group">
                      <td className="p-5">
                        <div className="flex items-center gap-3.5">
                          {p.mediaUrl ? (
                            <img src={p.mediaUrl} alt="" className="w-12 h-12 rounded-2xl object-cover shrink-0 shadow-sm border border-gray-200" />
                          ) : (
                            <div className="w-12 h-12 rounded-2xl bg-gray-100 flex items-center justify-center text-gray-500 font-bold shrink-0 shadow-sm border border-gray-200">
                              {p.title[0]?.toUpperCase()}
                            </div>
                          )}
                          <div>
                            <p className="font-bold text-gray-900 group-hover:text-brand-red transition-colors truncate max-w-xs">{p.title}</p>
                            <p className="text-xs text-gray-400 truncate max-w-xs mt-0.5">{p.description}</p>
                          </div>
                        </div>
                      </td>
                      <td className="p-5">
                        <span className={`px-3 py-1 rounded-full text-xs font-extrabold tracking-wide ${p.type === 'LOST' ? 'bg-red-50 text-brand-red border border-red-200' : 'bg-emerald-50 text-emerald-700 border border-emerald-200'}`}>
                          {p.type}
                        </span>
                      </td>
                      <td className="p-5">
                        <span className="px-2.5 py-1 bg-gray-100 rounded-xl text-xs font-bold text-gray-700">
                          {p.category}
                        </span>
                      </td>
                      <td className="p-5 text-gray-600 text-xs font-medium">{p.location}</td>
                      <td className="p-5 text-right space-x-2">
                        <button
                          onClick={() => handleOpenEdit(p)}
                          className="p-2.5 bg-blue-50 text-blue-600 hover:bg-blue-600 hover:text-white rounded-2xl transition-all shadow-sm inline-flex"
                          title="Edit Post"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeletePost(p.id)}
                          className="p-2.5 bg-red-50 text-red-600 hover:bg-red-600 hover:text-white rounded-2xl transition-all shadow-sm inline-flex"
                          title="Delete Post"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Edit Post Modal */}
      {editingPost && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-gray-100 scale-100 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between mb-6 pb-4 border-b border-gray-100">
              <div>
                <h3 className="text-xl font-black text-gray-900">Edit Post (Admin Moderation)</h3>
                <p className="text-xs text-gray-400 mt-0.5">Modify post details across the platform.</p>
              </div>
              <button onClick={() => setEditingPost(null)} className="p-2 bg-gray-100 hover:bg-gray-200 text-gray-500 rounded-full transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">Title</label>
                <input
                  type="text"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-2xl text-sm font-medium outline-none focus:ring-2 focus:ring-gray-900 transition-all"
                  required
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">Category</label>
                  <input
                    type="text"
                    value={editCategory}
                    onChange={(e) => setEditCategory(e.target.value)}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-2xl text-sm font-medium outline-none focus:ring-2 focus:ring-gray-900 transition-all"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">Location</label>
                  <input
                    type="text"
                    value={editLocation}
                    onChange={(e) => setEditLocation(e.target.value)}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-2xl text-sm font-medium outline-none focus:ring-2 focus:ring-gray-900 transition-all"
                    required
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">Description</label>
                <textarea
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  rows={4}
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-2xl text-sm font-medium outline-none focus:ring-2 focus:ring-gray-900 resize-none transition-all"
                  required
                />
              </div>
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setEditingPost(null)}
                  className="px-6 py-3 bg-gray-100 text-gray-600 font-bold rounded-2xl hover:bg-gray-200 text-sm transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-3 bg-gray-900 text-white font-bold rounded-2xl hover:bg-gray-800 text-sm shadow-md inline-flex items-center gap-2 transition-all"
                >
                  <Save className="w-4 h-4" /> Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete User Confirmation Modal */}
      {confirmingUser && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl border border-gray-100 text-center animate-in zoom-in-95 duration-200">
            <div className="w-16 h-16 bg-red-50 text-red-600 rounded-2xl flex items-center justify-center mx-auto mb-4 border border-red-100">
              <AlertTriangle className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-black text-gray-900 mb-2">Confirm User Removal</h3>
            <p className="text-xs text-gray-500 mb-6 leading-relaxed">
              Are you sure you want to delete user <strong className="text-gray-900">{confirmingUser.displayName || 'No Name'}</strong> ({confirmingUser.email || 'No Email'})? This action is permanent and cannot be undone.
            </p>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setConfirmingUser(null)}
                className="flex-1 px-5 py-3 bg-gray-100 text-gray-700 font-bold rounded-2xl hover:bg-gray-200 text-sm transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={executeDeleteUser}
                className="flex-1 px-5 py-3 bg-red-600 text-white font-bold rounded-2xl hover:bg-red-700 text-sm shadow-md shadow-red-600/20 transition-all"
              >
                Yes, Delete User
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
