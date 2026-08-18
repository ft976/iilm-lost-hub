import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { formatDistanceToNow } from 'date-fns';
import { MessageSquare, MapPin, Calendar, CheckCircle, Trash2, Check, Send } from 'lucide-react';
import { doc, updateDoc, deleteDoc, serverTimestamp, setDoc, getDoc, collection, onSnapshot } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { useAuth } from '../AuthProvider';
import { Post } from '../types';
import { cn } from '../lib/utils';
import CommentSection from './CommentSection';

interface PostCardProps {
  key?: string | number;
  post: Post;
  authorUsername?: string;
  authorName?: string;
  authorPhoto?: string;
}

export default function PostCard({ post, authorUsername, authorName, authorPhoto }: PostCardProps) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loadingAction, setLoadingAction] = useState(false);
  const [showConfirmMark, setShowConfirmMark] = useState(false);
  const [showConfirmDelete, setShowConfirmDelete] = useState(false);
  const [showComments, setShowComments] = useState(false);
  const [commentCount, setCommentCount] = useState(0);

  const isLost = post.type === 'LOST';
  const isRecovered = post.status === 'RECOVERED';
  const isAuthor = user && user.uid === post.authorId;

  useEffect(() => {
    const q = collection(db, 'posts', post.id, 'comments');
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setCommentCount(snapshot.size);
    }, (error) => {
      console.error("Error subscribing to comment count:", error);
    });
    return () => unsubscribe();
  }, [post.id]);

  const handleMarkFound = () => {
    if (!isAuthor) return;
    setShowConfirmMark(true);
  };

  const executeMarkFound = async () => {
    setLoadingAction(true);
    try {
      await updateDoc(doc(db, 'posts', post.id), {
        status: 'RECOVERED',
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `posts/${post.id}`);
    } finally {
      setLoadingAction(false);
    }
  };

  const handleDelete = () => {
    if (!isAuthor) return;
    setShowConfirmDelete(true);
  };

  const executeDelete = async () => {
    setLoadingAction(true);
    try {
      await deleteDoc(doc(db, 'posts', post.id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `posts/${post.id}`);
    } finally {
      setLoadingAction(false);
    }
  };

  const handleStartChat = async () => {
    if (!user || isAuthor) return;
    const chatId = [user.uid, post.authorId].sort().join('_');
    try {
      const chatDocRef = doc(db, 'chats', chatId);
      const chatDoc = await getDoc(chatDocRef);
      if (!chatDoc.exists()) {
        await setDoc(chatDocRef, {
          id: chatId,
          participantIds: [user.uid, post.authorId],
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      navigate('/inbox');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `chats/${chatId}`);
    }
  };

  return (
    <article className="bg-white border-b border-gray-100 p-4 sm:p-6 transition-all hover:bg-gray-50/50">
      <div className="flex items-center gap-3 mb-4">
        <Link to={`/profile/${post.authorId}`} className="flex items-center gap-3 flex-1 min-w-0 group">
          <div className="w-10 h-10 rounded-full bg-gray-100 overflow-hidden shrink-0 group-hover:ring-2 group-hover:ring-brand-blue transition-all">
            {authorPhoto ? (
              <img src={authorPhoto} alt={authorName} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-gray-400 font-medium">
                {authorName?.[0]?.toUpperCase() || '?'}
              </div>
            )}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-gray-900 truncate group-hover:text-brand-blue transition-colors">
              {authorName} <span className="text-gray-500 font-normal">@{authorUsername}</span>
            </p>
            <p className="text-xs text-gray-500">
              {formatDistanceToNow(post.createdAt?.toDate ? post.createdAt.toDate() : (post.createdAt ? new Date(post.createdAt) : new Date()), { addSuffix: true })}
            </p>
          </div>
        </Link>

        {isAuthor && (
          <div className="flex items-center gap-2">
            {!isRecovered && (
              <button
                onClick={handleMarkFound}
                disabled={loadingAction}
                title="Mark as Found / Recovered"
                className="px-3 py-1.5 bg-green-50 hover:bg-green-100 text-green-700 border border-green-200 rounded-xl transition-all flex items-center gap-1 text-xs font-bold shadow-sm"
              >
                <Check className="w-4 h-4" />
                <span>Found</span>
              </button>
            )}
            <button
              onClick={handleDelete}
              disabled={loadingAction}
              title="Delete Post"
              className="p-2 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 rounded-xl transition-all shadow-sm"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      <div className="mb-3 flex items-center gap-2">
        <span className={cn(
          "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold tracking-wide uppercase",
          isRecovered 
            ? "bg-green-100 text-green-800" 
            : isLost 
              ? "bg-brand-red/10 text-brand-red-dark border border-brand-red/20" 
              : "bg-brand-blue/10 text-brand-blue-dark border border-brand-blue/20"
        )}>
          {isRecovered ? 'Recovered / Found' : isLost ? 'Lost Item' : 'Found Item'}
        </span>
        <span className="text-base font-bold text-gray-900">{post.title}</span>
      </div>

      <p className="text-gray-700 text-sm mb-4 leading-relaxed">{post.description}</p>

      {post.mediaUrl && (
        <div className="mb-4 rounded-2xl overflow-hidden bg-gray-50 border border-gray-100 max-h-[500px] flex items-center justify-center">
          {post.mediaType === 'video' ? (
            <video src={post.mediaUrl} controls className="w-full h-full object-contain" />
          ) : (
            <img src={post.mediaUrl} alt={post.title} className="w-full h-auto object-cover max-h-[500px]" />
          )}
        </div>
      )}

      <div className="flex flex-wrap gap-y-2 gap-x-4 mb-4 text-sm text-gray-600">
        <div className="flex items-center gap-1.5">
          <MapPin className="w-4 h-4 text-gray-400" />
          {post.location}
        </div>
        <div className="flex items-center gap-1.5">
          <Calendar className="w-4 h-4 text-gray-400" />
          {post.date} {post.time && `• ${post.time}`}
        </div>
      </div>

      <div className="flex items-center gap-6 pt-3 border-t border-gray-50">
        <button
          onClick={() => setShowComments(!showComments)}
          className={cn(
            "flex items-center gap-2 transition-colors font-bold text-sm",
            showComments ? "text-gray-900" : "text-gray-500 hover:text-gray-900"
          )}
        >
          <MessageSquare className="w-4 h-4" />
          <span>Comments ({commentCount})</span>
        </button>

        {!isAuthor && user && (
          <button
            onClick={handleStartChat}
            className="flex items-center gap-2 text-brand-blue hover:text-brand-blue-dark transition-colors font-bold text-sm ml-auto"
          >
            <Send className="w-4 h-4" />
            <span>Message Owner</span>
          </button>
        )}
      </div>

      {showComments && <CommentSection postId={post.id} />}

      {/* Custom Confirmation Modal for Marking as Found */}
      {showConfirmMark && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full shadow-xl border border-gray-100 text-center animate-in zoom-in-95 duration-200">
            <div className="w-12 h-12 bg-green-50 text-green-600 rounded-full flex items-center justify-center mx-auto mb-4">
              <Check className="w-6 h-6" />
            </div>
            <h4 className="text-lg font-bold text-gray-900 mb-2">Mark as Found?</h4>
            <p className="text-sm text-gray-500 mb-6">Are you sure you want to mark this item as recovered and resolved?</p>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setShowConfirmMark(false)}
                className="flex-1 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-sm font-semibold transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowConfirmMark(false);
                  executeMarkFound();
                }}
                className="flex-1 py-2.5 bg-green-600 hover:bg-green-700 text-white rounded-xl text-sm font-semibold transition-colors"
              >
                Yes, Resolved
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Custom Confirmation Modal for Deleting */}
      {showConfirmDelete && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full shadow-xl border border-gray-100 text-center animate-in zoom-in-95 duration-200">
            <div className="w-12 h-12 bg-red-50 text-red-600 rounded-full flex items-center justify-center mx-auto mb-4">
              <Trash2 className="w-6 h-6" />
            </div>
            <h4 className="text-lg font-bold text-gray-900 mb-2">Delete Post?</h4>
            <p className="text-sm text-gray-500 mb-6">This will permanently remove this post from the campus network. This action cannot be undone.</p>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setShowConfirmDelete(false)}
                className="flex-1 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-sm font-semibold transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowConfirmDelete(false);
                  executeDelete();
                }}
                className="flex-1 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-xl text-sm font-semibold transition-colors"
              >
                Yes, Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </article>
  );
}
