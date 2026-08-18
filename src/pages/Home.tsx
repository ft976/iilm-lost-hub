import React, { useEffect, useState } from 'react';
import { collection, query, orderBy, onSnapshot, getDoc, doc, limit, deleteDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { useAuth } from '../AuthProvider';
import { Post, User as DbUser } from '../types';
import PostCard from '../components/PostCard';
import emptyImg from '../assets/images/empty.jpg';

export default function Home() {
  const { user } = useAuth();
  const [posts, setPosts] = useState<(Post & { author?: DbUser })[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'ALL' | 'LOST' | 'FOUND'>('ALL');

  useEffect(() => {
    const q = query(
      collection(db, 'posts'),
      orderBy('createdAt', 'desc'),
      limit(50)
    );

    const unsubscribe = onSnapshot(q, async (snapshot) => {
      try {
        const postData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Post));
        
        // Background check to delete current user's expired posts (older than 50 days)
        if (user) {
          postData.forEach(async (p) => {
            if (p.authorId === user.uid && p.createdAt) {
              const createdDate = (p.createdAt as any).toDate ? (p.createdAt as any).toDate() : new Date(p.createdAt as any);
              const diffTime = Math.abs(new Date().getTime() - createdDate.getTime());
              const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
              if (diffDays > 50) {
                try {
                  console.log(`Auto-deleting expired post: ${p.id}`);
                  await deleteDoc(doc(db, 'posts', p.id));
                } catch (err) {
                  console.error("Error auto-deleting expired post:", p.id, err);
                }
              }
            }
          });
        }

        // Fetch authors individually to avoid listing the entire users collection
        const authorIds = [...new Set(postData.map(p => p.authorId))].filter(Boolean);
        const usersMap: Record<string, DbUser> = {};
        
        await Promise.all(
          authorIds.map(async (uid) => {
            try {
              const uDoc = await getDoc(doc(db, 'users', uid));
              if (uDoc.exists()) {
                usersMap[uid] = uDoc.data() as DbUser;
              }
            } catch (err) {
              console.error("Error fetching user profile for feed:", uid, err);
            }
          })
        );

        const fullPosts = postData.map(p => ({
          ...p,
          author: usersMap[p.authorId]
        }));
        
        setPosts(fullPosts);
      } catch (error) {
        handleFirestoreError(error, OperationType.LIST, 'posts');
      } finally {
        setLoading(false);
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'posts');
    });

    return () => unsubscribe();
  }, [user]);

  const filteredPosts = posts.filter(p => {
    // Check type filter
    if (filter !== 'ALL' && p.type !== filter) return false;

    // Check if post is older than 50 days
    if (p.createdAt) {
      const createdDate = (p.createdAt as any).toDate ? (p.createdAt as any).toDate() : new Date(p.createdAt as any);
      const diffTime = Math.abs(new Date().getTime() - createdDate.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      if (diffDays > 50) return false;
    }
    return true;
  });

  return (
    <div className="pb-16 md:pb-0">
      <div className="sticky top-[57px] md:sticky md:top-0 z-10 px-3 py-3 border-b border-gray-100 bg-white/90 backdrop-blur-md grid grid-cols-3 gap-2 shadow-sm">
        {['ALL', 'LOST', 'FOUND'].map((f) => {
          const isActive = filter === f;
          return (
            <button
              key={f}
              onClick={() => setFilter(f as any)}
              className={`px-2 py-2.5 rounded-xl text-[11px] sm:text-xs font-extrabold text-center truncate transition-all duration-200 shadow-sm ${
                isActive
                  ? 'bg-gray-900 text-white shadow-md'
                  : 'bg-gray-50 text-gray-600 hover:bg-gray-100 border border-gray-200'
              }`}
            >
              {f === 'ALL' ? '⚡ All' : f === 'LOST' ? '🔴 Lost' : '🟢 Found'}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="p-12 flex justify-center items-center">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-brand-red"></div>
        </div>
      ) : filteredPosts.length === 0 ? (
        <div className="p-12 text-center flex flex-col items-center">
          <div className="w-48 h-48 mb-6 overflow-hidden rounded-3xl shadow-sm border border-gray-100 bg-white p-2">
            <img src={emptyImg} alt="Empty State" className="w-full h-full object-cover rounded-2xl" />
          </div>
          <h3 className="text-xl font-bold text-gray-900 mb-2">It's quiet here...</h3>
          <p className="text-gray-500 max-w-sm mx-auto">Nobody has reported any items matching this filter yet. Be the first to post a lost or found item.</p>
        </div>
      ) : (
        <div className="flex flex-col">
          {filteredPosts.map(post => (
            <PostCard
              key={post.id}
              post={post}
              authorName={post.author?.displayName}
              authorUsername={post.author?.username}
              authorPhoto={post.author?.photoURL}
            />
          ))}
        </div>
      )}
    </div>
  );
}
