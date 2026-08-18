import React, { useState, useEffect } from 'react';
import { Link, useLocation, Outlet, useNavigate } from 'react-router-dom';
import { Home, Search, PlusSquare, Bell, MessageCircle, User, Shield, X, Info, MessageSquare, AlertCircle, Users, CheckCheck, Github, Linkedin } from 'lucide-react';
import { doc, getDoc, updateDoc, arrayUnion, query, collection, orderBy, onSnapshot, limit } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { cn } from '../lib/utils';
import { useAuth } from '../AuthProvider';
import logo from '../assets/images/logo.jpg';
import { User as DbUser } from '../types';

export default function Layout() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user, dbUser } = useAuth();

  // Notification states
  const [showNotifs, setShowNotifs] = useState(false);
  const [notifTab, setNotifTab] = useState<'UPDATES' | 'FOLLOWERS'>('UPDATES');
  const [followerProfiles, setFollowerProfiles] = useState<DbUser[]>([]);
  const [loadingFollowers, setLoadingFollowers] = useState(false);
  
  // Real-time post updates by followed students
  const [realUpdates, setRealUpdates] = useState<any[]>([]);
  const [loadingUpdates, setLoadingUpdates] = useState(false);

  useEffect(() => {
    if (!showNotifs) return;

    setLoadingUpdates(true);
    const q = query(
      collection(db, 'posts'),
      orderBy('createdAt', 'desc'),
      limit(30)
    );

    const unsubscribe = onSnapshot(q, async (snapshot) => {
      try {
        const postsList: any[] = [];
        const authorIdsToFetch: string[] = [];

        snapshot.forEach((docSnap) => {
          const data = docSnap.data();
          // Keep posts created by followed users only, and not the current user
          if (dbUser?.following?.includes(data.authorId) && data.authorId !== user?.uid) {
            postsList.push({ id: docSnap.id, ...data });
            if (!authorIdsToFetch.includes(data.authorId)) {
              authorIdsToFetch.push(data.authorId);
            }
          }
        });

        const authorMap: Record<string, DbUser> = {};
        await Promise.all(
          authorIdsToFetch.map(async (aid) => {
            const uDoc = await getDoc(doc(db, 'users', aid));
            if (uDoc.exists()) {
              authorMap[aid] = uDoc.data() as DbUser;
            }
          })
        );

        const updates = postsList.map(p => ({
          id: p.id,
          author: authorMap[p.authorId],
          title: p.title,
          type: p.type,
          createdAt: p.createdAt,
          location: p.location
        }));

        setRealUpdates(updates);
      } catch (err) {
        console.error("Error loading real layout updates:", err);
      } finally {
        setLoadingUpdates(false);
      }
    });

    return () => unsubscribe();
  }, [showNotifs, dbUser?.following, user?.uid]);

  useEffect(() => {
    if (!showNotifs || !dbUser?.followers || dbUser.followers.length === 0) {
      setFollowerProfiles([]);
      return;
    }

    let active = true;
    async function fetchFollowerDetails() {
      setLoadingFollowers(true);
      try {
        const list: DbUser[] = [];
        for (const followerId of dbUser?.followers || []) {
          const userDoc = await getDoc(doc(db, 'users', followerId));
          if (userDoc.exists() && active) {
            list.push(userDoc.data() as DbUser);
          }
        }
        if (active) {
          setFollowerProfiles(list);
        }
      } catch (error) {
        console.error("Error fetching follower profiles for layout notifications:", error);
      } finally {
        if (active) setLoadingFollowers(false);
      }
    }

    fetchFollowerDetails();
    return () => {
      active = false;
    };
  }, [showNotifs, dbUser?.followers]);

  const handleFollowBack = async (targetUser: DbUser) => {
    if (!user || !dbUser) return;
    try {
      const targetUserRef = doc(db, 'users', targetUser.uid);
      const currentUserRef = doc(db, 'users', user.uid);
      
      await updateDoc(targetUserRef, {
        followers: arrayUnion(user.uid)
      });
      await updateDoc(currentUserRef, {
        following: arrayUnion(targetUser.uid)
      });
    } catch (err) {
      console.error("Error following back user in layout:", err);
    }
  };

  const navItems = [
    { name: 'Home', path: '/', icon: Home },
    { name: 'Search', path: '/search', icon: Search },
    { name: 'Post', path: '/create', icon: PlusSquare },
    { name: 'Inbox', path: '/inbox', icon: MessageCircle },
    ...((user?.email === 'lnx.rehan97@gmail.com' || dbUser?.email === 'lnx.rehan97@gmail.com') ? [{ name: 'Admin Panel', path: '/admin', icon: Shield }] : []),
    { name: 'Profile', path: '/profile', icon: User },
  ];

  if (!dbUser) {
    return <div className="min-h-screen bg-gray-50"><Outlet /></div>;
  }

  return (
    <div className={cn("min-h-screen bg-gray-50 md:pl-64", pathname === '/inbox' ? 'pb-0' : 'pb-16 md:pb-0')}>
      {/* Sidebar for Desktop */}
      <aside className="hidden md:flex flex-col fixed inset-y-0 left-0 w-64 bg-white border-r border-gray-100 shadow-sm z-20">
        <div className="p-6 flex items-center justify-between border-b border-gray-50">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden flex-shrink-0 p-1">
              <img src={logo} alt="LostHub Logo" className="w-full h-full object-contain rounded-lg" />
            </div>
            <h1 className="text-lg font-extrabold text-gray-900 tracking-tight">LostHub <span className="text-brand-red">IILM</span></h1>
          </div>
          
          <div className="flex items-center gap-1.5">
            {/* Info Button */}
            <button
              onClick={() => navigate('/info')}
              className="p-2 bg-gray-50 hover:bg-gray-100 border border-gray-200/50 rounded-xl transition-colors"
              title="About & Terms"
            >
              <Info className="w-4.5 h-4.5 text-gray-600" />
            </button>

            {/* Notification Icon in Sidebar */}
            <button
              onClick={() => setShowNotifs(true)}
              className="p-2 bg-gray-50 hover:bg-gray-100 border border-gray-200/50 rounded-xl transition-colors relative"
              title="Notifications"
            >
              <Bell className="w-4.5 h-4.5 text-gray-600" />
              <span className="absolute top-1 right-1 w-1.5 h-1.5 bg-brand-red rounded-full animate-pulse" />
            </button>
          </div>
        </div>
        
        <nav className="flex-1 px-4 py-6 space-y-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.path;
            return (
              <Link
                key={item.name}
                to={item.path}
                className={cn(
                  "flex items-center gap-3 px-3 py-3 rounded-xl transition-all text-base font-medium",
                  isActive 
                    ? "bg-brand-red text-white shadow-md transform scale-105" 
                    : "text-gray-600 hover:bg-gray-50 hover:text-brand-blue"
                )}
              >
                <Icon className={cn("w-6 h-6", isActive ? "stroke-[2.5px]" : "stroke-[2px]")} />
                {item.name}
              </Link>
            );
          })}
        </nav>
      </aside>

      {/* Main Content Area */}
      <main className={cn(
        "w-full min-h-screen bg-white transition-all",
        pathname === '/inbox' ? 'w-full' : 'max-w-2xl mx-auto border-x border-gray-100 shadow-sm'
      )}>
        {/* Mobile Header with Notification Icon */}
        {pathname !== '/inbox' && (
          <header className="md:hidden sticky top-0 z-10 bg-white/90 backdrop-blur-md border-b border-gray-100 px-4 py-3 flex items-center justify-between shadow-sm">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-white rounded-lg shadow-sm border border-gray-100 overflow-hidden p-1">
                <img src={logo} alt="LostHub Logo" className="w-full h-full object-contain rounded-md" />
              </div>
              <h1 className="text-lg font-extrabold text-gray-900 tracking-tight">LostHub <span className="text-brand-red">IILM</span></h1>
            </div>
            
            <div className="flex items-center gap-1.5">
              {/* Info Button */}
              <button
                onClick={() => navigate('/info')}
                className="p-2 bg-gray-50 hover:bg-gray-100 border border-gray-200/50 rounded-xl transition-colors"
                title="About & Terms"
              >
                <Info className="w-4.5 h-4.5 text-gray-600" />
              </button>

              <button
                onClick={() => setShowNotifs(true)}
                className="p-2 bg-gray-50 hover:bg-gray-100 border border-gray-200/50 rounded-xl transition-colors relative"
                title="Notifications"
              >
                <Bell className="w-4.5 h-4.5 text-gray-600" />
                <span className="absolute top-1 right-1 w-1.5 h-1.5 bg-brand-red rounded-full animate-pulse" />
              </button>
            </div>
          </header>
        )}
        
        <Outlet />
      </main>

      {/* Bottom Nav for Mobile */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 bg-white border-t border-gray-100 flex justify-around p-3 z-50 pb-safe shadow-[0_-4px_20px_rgba(0,0,0,0.05)]">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.path;
          return (
            <Link
              key={item.name}
              to={item.path}
              className={cn(
                "p-2 rounded-xl transition-all flex flex-col items-center gap-1",
                isActive ? "text-brand-red transform scale-110" : "text-gray-500 hover:text-gray-900"
              )}
            >
              <Icon className={cn("w-6 h-6", isActive ? "stroke-[2.5px]" : "stroke-2")} />
            </Link>
          );
        })}
      </nav>

      {/* Global Notifications Slideover Drawer */}
      {showNotifs && (
        <div className="fixed inset-0 z-[120] bg-black/40 backdrop-blur-xs flex justify-end">
          <div className="bg-white w-full max-w-sm h-full shadow-2xl p-6 flex flex-col animate-in slide-in-from-right duration-200">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100 mb-4 shrink-0">
              <div>
                <h3 className="text-lg font-extrabold text-gray-900 flex items-center gap-2">
                  <Bell className="w-5 h-5 text-gray-900" /> Notifications
                </h3>
                <p className="text-xs text-gray-500 font-medium mt-0.5">Campus activity & post updates</p>
              </div>
              <button
                onClick={() => setShowNotifs(false)}
                className="p-2 bg-gray-100 hover:bg-gray-200 text-gray-600 rounded-full transition-all"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Navigation Tabs inside Global Notification slide-over */}
            <div className="flex bg-gray-100 p-1 rounded-xl gap-1 mb-4 shrink-0">
              <button
                type="button"
                onClick={() => setNotifTab('UPDATES')}
                className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                  notifTab === 'UPDATES'
                    ? 'bg-white text-gray-900 shadow-xs'
                    : 'text-gray-500 hover:text-gray-950'
                }`}
              >
                <Bell className="w-3.5 h-3.5" /> Updates
              </button>
              <button
                type="button"
                onClick={() => setNotifTab('FOLLOWERS')}
                className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                  notifTab === 'FOLLOWERS'
                    ? 'bg-white text-gray-900 shadow-xs'
                    : 'text-gray-500 hover:text-gray-950'
                }`}
              >
                <Users className="w-3.5 h-3.5" /> Followers ({dbUser?.followers?.length || 0})
              </button>
            </div>

            <div className="flex-1 overflow-y-auto no-scrollbar pr-1">
              {notifTab === 'UPDATES' ? (
                <div className="space-y-4">
                  {loadingUpdates ? (
                    <div className="flex justify-center items-center py-8">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-red"></div>
                    </div>
                  ) : realUpdates.length === 0 ? (
                    <div className="p-4 text-center">
                      <Users className="w-10 h-10 text-gray-300 mx-auto mb-2" />
                      <p className="text-xs text-gray-400 font-medium italic">No recent activity from students you follow.</p>
                      <p className="text-[11px] text-gray-400 mt-1">Follow other students on campus to get real-time feed updates!</p>
                    </div>
                  ) : (
                    realUpdates.map((update) => (
                      <div
                        key={update.id}
                        onClick={() => {
                          setShowNotifs(false);
                          navigate('/');
                        }}
                        className="p-3 bg-gray-50 hover:bg-gray-100/80 border border-gray-100 rounded-2xl flex items-start gap-3 transition-colors cursor-pointer"
                      >
                        <div className="w-9 h-9 rounded-full bg-white border border-gray-100 overflow-hidden shrink-0">
                          {update.author?.photoURL ? (
                            <img src={update.author.photoURL} alt={update.author.displayName} className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-gray-400 text-xs font-bold bg-white">
                              {update.author?.displayName?.[0]?.toUpperCase() || '?'}
                            </div>
                          )}
                        </div>
                        <div className="flex-1 min-w-0 text-xs">
                          <p className="font-bold text-gray-900">
                            {update.author?.displayName || 'Someone'} posted a{' '}
                            <span className={update.type === 'LOST' ? 'text-brand-red' : 'text-brand-blue font-bold'}>
                              {update.type}
                            </span>{' '}
                            item
                          </p>
                          <p className="text-gray-600 mt-1 font-medium truncate">"{update.title}"</p>
                          <p className="text-[10px] text-gray-400 mt-1 font-semibold">📍 {update.location}</p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  {loadingFollowers ? (
                    <div className="flex justify-center items-center py-8">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-red"></div>
                    </div>
                  ) : followerProfiles.length === 0 ? (
                    <div className="text-center py-8">
                      <Users className="w-10 h-10 text-gray-300 mx-auto mb-2" />
                      <p className="text-xs text-gray-400 italic">No followers yet. Share your profile with other students!</p>
                    </div>
                  ) : (
                    followerProfiles.map((follower) => {
                      const isCurrentUserFollowing = dbUser?.following?.includes(follower.uid);
                      return (
                        <div 
                          key={follower.uid} 
                          className="p-3 bg-gray-50 hover:bg-gray-100/70 border border-gray-100 rounded-2xl flex items-center gap-3 transition-colors"
                        >
                          {/* Clicking profile avatar / info redirects directly */}
                          <div 
                            onClick={() => {
                              setShowNotifs(false);
                              navigate(`/profile/${follower.uid}`);
                            }}
                            className="w-10 h-10 rounded-full bg-white border border-gray-200 overflow-hidden shrink-0 cursor-pointer hover:ring-2 hover:ring-brand-blue transition-all"
                          >
                            {follower.photoURL ? (
                              <img src={follower.photoURL} alt={follower.displayName} className="w-full h-full object-cover" />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-gray-400 text-sm font-bold bg-white">
                                {follower.displayName?.[0]?.toUpperCase() || '?'}
                              </div>
                            )}
                          </div>
                          
                          <div 
                            onClick={() => {
                              setShowNotifs(false);
                              navigate(`/profile/${follower.uid}`);
                            }}
                            className="flex-1 min-w-0 cursor-pointer"
                          >
                            <p className="text-xs font-bold text-gray-900 truncate hover:text-brand-blue transition-colors">
                              {follower.displayName}
                            </p>
                            <p className="text-[10px] text-gray-400 truncate">@{follower.username}</p>
                            {follower.course && (
                              <p className="text-[9px] text-gray-400 truncate font-semibold mt-0.5">{follower.course} • Sem {follower.semester}</p>
                            )}
                          </div>

                          <div className="shrink-0">
                            {isCurrentUserFollowing ? (
                              <span className="inline-flex items-center gap-0.5 px-2 py-1 bg-green-50 text-green-700 border border-green-100 rounded-lg text-[9px] font-bold">
                                <CheckCheck className="w-3 h-3" /> Mutual
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleFollowBack(follower)}
                                className="px-2.5 py-1 bg-gray-900 hover:bg-gray-800 text-white rounded-lg text-[10px] font-bold shadow-xs transition-colors flex items-center gap-0.5"
                              >
                                Follow
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              )}
            </div>

            <div className="pt-4 border-t border-gray-100 text-center shrink-0">
              <button
                onClick={() => setShowNotifs(false)}
                className="w-full py-2.5 bg-gray-900 hover:bg-gray-800 text-white rounded-xl text-xs font-bold transition-all shadow-sm"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
