import React, { useState, useEffect } from 'react';
import { collection, query, orderBy, getDocs, getDoc, doc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { Post, User as DbUser } from '../types';
import PostCard from '../components/PostCard';
import { Search as SearchIcon, X, Sparkles } from 'lucide-react';

export default function Search() {
  const [posts, setPosts] = useState<(Post & { author?: DbUser })[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    async function fetchData() {
      try {
        const postsQuery = query(collection(db, 'posts'), orderBy('createdAt', 'desc'));
        const postsSnap = await getDocs(postsQuery);
        const postsList: Post[] = [];
        postsSnap.forEach(doc => {
          postsList.push({ id: doc.id, ...doc.data() } as Post);
        });

        const authorIds = [...new Set(postsList.map(p => p.authorId))].filter(Boolean);
        const usersMap: Record<string, DbUser> = {};
        await Promise.all(
          authorIds.map(async (uid) => {
            try {
              const uDoc = await getDoc(doc(db, 'users', uid));
              if (uDoc.exists()) {
                usersMap[uid] = uDoc.data() as DbUser;
              }
            } catch (err) {
              console.error("Error fetching search result user:", uid, err);
            }
          })
        );

        const fullPostsList = postsList.map(p => ({
          ...p,
          author: usersMap[p.authorId]
        }));
        setPosts(fullPostsList);
      } catch (error) {
        handleFirestoreError(error, OperationType.LIST, 'posts');
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  const filteredPosts = posts.filter(post => {
    // Check if post is older than 50 days
    if (post.createdAt) {
      const createdDate = (post.createdAt as any).toDate ? (post.createdAt as any).toDate() : new Date(post.createdAt as any);
      const diffTime = Math.abs(new Date().getTime() - createdDate.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      if (diffDays > 50) return false;
    }

    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      post.title.toLowerCase().includes(q) ||
      post.description.toLowerCase().includes(q) ||
      post.location.toLowerCase().includes(q) ||
      post.category.toLowerCase().includes(q)
    );
  });

  return (
    <div className="pb-20 max-w-2xl mx-auto p-4 sm:p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-black text-gray-900 mb-2">Search Items</h1>
        <p className="text-sm text-gray-500">Find lost and found items across campus instantly.</p>
      </div>

      <div className="relative mb-6">
        <SearchIcon className="absolute left-4 top-4 w-5 h-5 text-gray-400" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search by item name, location, or keyword..."
          autoFocus
          className="w-full pl-12 pr-10 py-4 bg-white border border-gray-200 rounded-2xl focus:ring-2 focus:ring-gray-900 focus:border-transparent outline-none transition-all text-sm font-medium shadow-sm"
        />
        {searchQuery && (
          <button onClick={() => setSearchQuery('')} className="absolute right-4 top-4 text-gray-400 hover:text-gray-600">
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {loading ? (
        <div className="p-16 flex justify-center items-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-red"></div>
        </div>
      ) : filteredPosts.length === 0 ? (
        <div className="p-12 text-center bg-white rounded-3xl border border-gray-100 shadow-sm">
          <SearchIcon className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <h3 className="font-bold text-gray-800 mb-1">No matching items</h3>
          <p className="text-xs text-gray-500">Try searching with different keywords.</p>
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden divide-y divide-gray-100">
          <div className="p-4 bg-gray-50/50 text-xs font-bold text-gray-500 uppercase tracking-wider">
            Results ({filteredPosts.length})
          </div>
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
