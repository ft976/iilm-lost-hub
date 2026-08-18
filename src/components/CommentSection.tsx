import React, { useState, useEffect } from 'react';
import { collection, query, orderBy, onSnapshot, doc, setDoc, deleteDoc, getDoc, serverTimestamp } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { useAuth } from '../AuthProvider';
import { Comment, User as DbUser } from '../types';
import { formatDistanceToNow } from 'date-fns';
import { Send, Trash2, MessageSquare, Loader2, MessageCircle } from 'lucide-react';

interface CommentSectionProps {
  postId: string;
}

export default function CommentSection({ postId }: CommentSectionProps) {
  const { user, dbUser } = useAuth();
  const [comments, setComments] = useState<Comment[]>([]);
  const [profiles, setProfiles] = useState<Record<string, DbUser>>({});
  const [newComment, setNewComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [loadingComments, setLoadingComments] = useState(true);
  
  // Custom states for replies and deleting
  const [replyingToComment, setReplyingToComment] = useState<Comment | null>(null);
  const [commentToDelete, setCommentToDelete] = useState<string | null>(null);

  // Subscribe to comments
  useEffect(() => {
    const q = query(
      collection(db, 'posts', postId, 'comments'),
      orderBy('createdAt', 'asc')
    );

    const unsubscribe = onSnapshot(q, async (snapshot) => {
      try {
        const list: Comment[] = [];
        const authorIdsToFetch: string[] = [];

        snapshot.forEach((docSnap) => {
          const data = docSnap.data();
          const comment: Comment = {
            id: docSnap.id,
            authorId: data.authorId,
            text: data.text,
            createdAt: data.createdAt,
          };
          list.push(comment);

          if (data.authorId && !profiles[data.authorId] && !authorIdsToFetch.includes(data.authorId)) {
            authorIdsToFetch.push(data.authorId);
          }
        });

        // Fetch missing profiles
        if (authorIdsToFetch.length > 0) {
          const newProfiles = { ...profiles };
          await Promise.all(
            authorIdsToFetch.map(async (uid) => {
              try {
                const uDoc = await getDoc(doc(db, 'users', uid));
                if (uDoc.exists()) {
                  newProfiles[uid] = uDoc.data() as DbUser;
                }
              } catch (err) {
                console.error("Error fetching commenter profile:", uid, err);
              }
            })
          );
          setProfiles(newProfiles);
        }

        setComments(list);
      } catch (error) {
        console.error("Error loading comments:", error);
      } finally {
        setLoadingComments(false);
      }
    }, (error) => {
      console.error("Error in comments subscription:", error);
      setLoadingComments(false);
    });

    return () => unsubscribe();
  }, [postId, profiles]);

  const handleReplyTo = (comment: Comment) => {
    setReplyingToComment(comment);
    const author = profiles[comment.authorId];
    const mention = author ? `@${author.username} ` : '';
    setNewComment(mention);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !newComment.trim() || submitting) return;

    setSubmitting(true);
    const commentRef = doc(collection(db, 'posts', postId, 'comments'));
    const commentId = commentRef.id;

    try {
      await setDoc(commentRef, {
        id: commentId,
        authorId: user.uid,
        text: newComment.trim(),
        createdAt: serverTimestamp(),
      });
      setNewComment('');
      setReplyingToComment(null);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `posts/${postId}/comments/${commentId}`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteComment = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'posts', postId, 'comments', id));
      setCommentToDelete(null);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `posts/${postId}/comments/${id}`);
    }
  };

  // Helper to render comments with clickable mentions
  const renderCommentText = (text: string) => {
    const match = text.match(/^(@\w+)\s+(.*)$/);
    if (match) {
      const [, username, rest] = match;
      return (
        <p className="text-xs text-gray-700 leading-relaxed break-words">
          <span className="font-extrabold text-brand-blue bg-brand-blue/10 px-1.5 py-0.5 rounded-md mr-1 select-none">
            {username}
          </span>
          {rest}
        </p>
      );
    }
    return <p className="text-xs text-gray-700 leading-relaxed break-words">{text}</p>;
  };

  return (
    <div className="mt-4 pt-4 border-t border-gray-100 bg-gray-50/50 rounded-2xl p-4">
      <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-4 flex items-center gap-1.5">
        <MessageSquare className="w-3.5 h-3.5" /> Comments ({comments.length})
      </h4>

      {/* Comment List */}
      {loadingComments ? (
        <div className="flex justify-center items-center py-4">
          <Loader2 className="w-5 h-5 text-gray-400 animate-spin" />
        </div>
      ) : comments.length === 0 ? (
        <p className="text-xs text-gray-400 py-2 italic">No comments yet. Start the conversation!</p>
      ) : (
        <div className="space-y-4 mb-4 max-h-[300px] overflow-y-auto pr-1 no-scrollbar">
          {comments.map((comment) => {
            const author = profiles[comment.authorId];
            const isCommentOwner = user && user.uid === comment.authorId;
            return (
              <div key={comment.id} className="flex items-start gap-2.5 text-sm group">
                <div className="w-7 h-7 rounded-full bg-gray-200 overflow-hidden shrink-0 mt-0.5 border border-gray-100">
                  {author?.photoURL ? (
                    <img src={author.photoURL} alt={author.displayName} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-gray-400 text-xs font-bold bg-white">
                      {author?.displayName?.[0]?.toUpperCase() || '?'}
                    </div>
                  )}
                </div>
                <div className="flex-1 bg-white p-3 rounded-2xl border border-gray-100 shadow-xs relative">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <p className="text-xs font-bold text-gray-900 truncate">
                      {author?.displayName || 'User'} <span className="text-gray-400 font-medium">@{author?.username || 'user'}</span>
                    </p>
                    <p className="text-[10px] text-gray-400 shrink-0">
                      {comment.createdAt ? formatDistanceToNow(comment.createdAt.toDate ? comment.createdAt.toDate() : new Date(comment.createdAt), { addSuffix: false }) : 'just now'}
                    </p>
                  </div>
                  
                  {renderCommentText(comment.text)}

                  <div className="flex items-center gap-3 mt-1.5">
                    <button
                      type="button"
                      onClick={() => handleReplyTo(comment)}
                      className="text-[10px] font-extrabold text-brand-blue hover:text-brand-blue-dark transition-colors flex items-center gap-1"
                    >
                      <MessageCircle className="w-3 h-3" />
                      <span>Reply</span>
                    </button>
                  </div>

                  {isCommentOwner && (
                    <button
                      onClick={() => setCommentToDelete(comment.id)}
                      className="absolute right-2 top-2 p-1 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors opacity-0 group-hover:opacity-100 focus:opacity-100"
                      title="Delete Comment"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Input Form */}
      {user && (
        <form onSubmit={handleSubmit} className="block w-full">
          {replyingToComment && (
            <div className="flex items-center justify-between px-3 py-1.5 bg-brand-blue/5 border border-brand-blue/10 rounded-xl mb-2 text-[10px] text-brand-blue-dark font-semibold">
              <span>Replying to @{profiles[replyingToComment.authorId]?.username || 'user'}</span>
              <button
                type="button"
                onClick={() => setReplyingToComment(null)}
                className="text-gray-400 hover:text-gray-600 font-bold"
              >
                ✕
              </button>
            </div>
          )}
          <div className="flex gap-2 items-center">
            <input
              type="text"
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              placeholder="Write a comment..."
              maxLength={500}
              required
              className="flex-1 px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-xs font-semibold text-gray-900 placeholder-gray-400 outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent transition-all shadow-sm"
            />
            <button
              type="submit"
              disabled={submitting || !newComment.trim()}
              className="p-2.5 bg-gray-900 text-white rounded-xl hover:bg-gray-800 disabled:opacity-40 transition-colors shrink-0 shadow-md flex items-center justify-center"
            >
              {submitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
            </button>
          </div>
        </form>
      )}

      {/* Custom Comment Delete Dialog */}
      {commentToDelete && (
        <div className="fixed inset-0 z-[110] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 max-w-xs w-full shadow-2xl border border-gray-100 text-center animate-in zoom-in-95 duration-200">
            <div className="w-10 h-10 bg-red-50 text-red-500 rounded-full flex items-center justify-center mx-auto mb-3">
              <Trash2 className="w-5 h-5" />
            </div>
            <h5 className="text-sm font-bold text-gray-900 mb-1">Delete Comment?</h5>
            <p className="text-xs text-gray-500 mb-5">This comment will be removed permanently.</p>
            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => setCommentToDelete(null)}
                className="flex-1 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-xs font-semibold transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleDeleteComment(commentToDelete)}
                className="flex-1 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-semibold transition-colors"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
