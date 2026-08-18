import React, { useState, useEffect, useRef } from 'react';
import { collection, query, where, orderBy, onSnapshot, serverTimestamp, doc, updateDoc, getDoc, setDoc, getDocs } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { useAuth } from '../AuthProvider';
import { Chat, Message, User as DbUser } from '../types';
import { MessageSquare, Send, ArrowLeft, User as UserIcon, Search, CheckCheck } from 'lucide-react';

export default function Inbox() {
  const { user, dbUser } = useAuth();
  const [chats, setChats] = useState<(Chat & { otherUser?: DbUser })[]>([]);
  const [allUsers, setAllUsers] = useState<DbUser[]>([]);
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [loadingChats, setLoadingChats] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [otherUserCache, setOtherUserCache] = useState<Record<string, DbUser>>({});

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Fetch followed users directly for coordinate direct message tray
  useEffect(() => {
    if (!user || !dbUser) return;
    async function fetchFollowingUsers() {
      try {
        const followingIds = dbUser?.following || [];
        if (followingIds.length === 0) {
          setAllUsers([]);
          return;
        }
        const list: DbUser[] = [];
        await Promise.all(
          followingIds.map(async (uid) => {
            try {
              const uDoc = await getDoc(doc(db, 'users', uid));
              if (uDoc.exists()) {
                list.push(uDoc.data() as DbUser);
              }
            } catch (err) {
              console.error("Error fetching followed user details for inbox:", uid, err);
            }
          })
        );
        setAllUsers(list);
      } catch (error) {
        console.error("Error in inbox following fetch:", error);
      }
    }
    fetchFollowingUsers();
  }, [user, dbUser]);

  const followingUsers = allUsers;

  // Fetch chats
  useEffect(() => {
    if (!user) return;
    const q = query(
      collection(db, 'chats'),
      where('participantIds', 'array-contains', user.uid),
      orderBy('updatedAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, async (snapshot) => {
      const chatsList: (Chat & { otherUser?: DbUser })[] = [];
      const userCacheTemp = { ...otherUserCache };

      for (const docSnap of snapshot.docs) {
        const chatData = docSnap.data() as Chat;
        const otherUserId = chatData.participantIds.find(id => id !== user.uid);
        
        let otherUser = otherUserId ? userCacheTemp[otherUserId] : undefined;
        if (otherUserId && !otherUser) {
          try {
            const userDoc = await getDoc(doc(db, 'users', otherUserId));
            if (userDoc.exists()) {
              otherUser = userDoc.data() as DbUser;
              userCacheTemp[otherUserId] = otherUser;
            }
          } catch (err) {
            console.error(err);
          }
        }

        chatsList.push({ ...chatData, otherUser });
      }

      setOtherUserCache(userCacheTemp);
      setChats(chatsList);
      setLoadingChats(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'chats');
      setLoadingChats(false);
    });

    return () => unsubscribe();
  }, [user]);

  // Fetch messages for active chat
  useEffect(() => {
    if (!activeChatId) {
      setMessages([]);
      return;
    }

    setLoadingMessages(true);
    const messagesQuery = query(
      collection(db, 'chats', activeChatId, 'messages'),
      orderBy('createdAt', 'asc')
    );

    const unsubscribe = onSnapshot(messagesQuery, (snapshot) => {
      const msgs: Message[] = [];
      snapshot.forEach(doc => {
        msgs.push(doc.data() as Message);
      });
      setMessages(msgs);
      setLoadingMessages(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, `chats/${activeChatId}/messages`);
      setLoadingMessages(false);
    });

    return () => unsubscribe();
  }, [activeChatId]);

  const handleStartChatWithUser = async (targetUser: DbUser) => {
    if (!user) return;
    const chatId = [user.uid, targetUser.uid].sort().join('_');
    try {
      const chatDocRef = doc(db, 'chats', chatId);
      const chatDoc = await getDoc(chatDocRef);
      if (!chatDoc.exists()) {
        await setDoc(chatDocRef, {
          id: chatId,
          participantIds: [user.uid, targetUser.uid],
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      setActiveChatId(chatId);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `chats/${chatId}`);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !activeChatId || !user) return;

    const text = newMessage.trim();
    setNewMessage('');
    const messageId = crypto.randomUUID();

    try {
      await setDoc(doc(db, 'chats', activeChatId, 'messages', messageId), {
        id: messageId,
        senderId: user.uid,
        text,
        createdAt: serverTimestamp(),
      });

      await updateDoc(doc(db, 'chats', activeChatId), {
        lastMessage: text,
        lastMessageTime: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `chats/${activeChatId}/messages/${messageId}`);
    }
  };

  const activeChat = chats.find(c => c.id === activeChatId);
  const filteredChats = chats.filter(chat => {
    if (!searchQuery.trim()) return true;
    const name = chat.otherUser?.displayName?.toLowerCase() || '';
    const username = chat.otherUser?.username?.toLowerCase() || '';
    const msg = chat.lastMessage?.toLowerCase() || '';
    const q = searchQuery.toLowerCase();
    return name.includes(q) || username.includes(q) || msg.includes(q);
  });

  return (
    <div className="flex h-screen w-full bg-white overflow-hidden">
      {/* Chats List Sidebar */}
      <div className={`w-full md:w-80 border-r border-gray-100 bg-white flex flex-col ${activeChatId ? 'hidden md:flex' : 'flex'}`}>
        <div className="p-4 border-b border-gray-100 flex items-center justify-between">
          <h1 className="text-2xl font-black text-gray-900">Messages</h1>
          <span className="text-xs font-extrabold bg-brand-blue/10 text-brand-blue-dark px-3 py-1 rounded-full">{chats.length}</span>
        </div>

        {/* Instagram-style Direct Users Tray for Following */}
        {followingUsers.length > 0 ? (
          <div className="p-4 border-b border-gray-100 overflow-x-auto no-scrollbar">
            <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">Following ({followingUsers.length})</p>
            <div className="flex gap-4">
              {followingUsers.map(u => (
                <div
                  key={u.uid}
                  onClick={() => handleStartChatWithUser(u)}
                  className="flex flex-col items-center gap-1.5 cursor-pointer shrink-0 group"
                >
                  <div className="w-14 h-14 rounded-full p-0.5 bg-gradient-to-tr from-yellow-400 via-brand-red to-purple-600 group-hover:scale-105 transition-transform">
                    <div className="w-full h-full rounded-full bg-white p-0.5 overflow-hidden">
                      {u.photoURL ? (
                        <img src={u.photoURL} alt={u.displayName} className="w-full h-full object-cover rounded-full" />
                      ) : (
                        <div className="w-full h-full bg-gray-100 flex items-center justify-center text-gray-600 font-bold rounded-full">
                          {u.displayName?.[0]?.toUpperCase()}
                        </div>
                      )}
                    </div>
                  </div>
                  <span className="text-xs font-medium text-gray-700 truncate w-16 text-center">
                    {u.displayName.split(' ')[0]}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="p-4 border-b border-gray-100 text-center bg-gray-50/50">
            <p className="text-xs text-gray-500 font-medium">Follow campus users on their profiles or posts to chat with them here!</p>
          </div>
        )}

        {/* Search Chats Input */}
        <div className="p-3 border-b border-gray-100 bg-gray-50/30">
          <div className="relative">
            <Search className="absolute left-3.5 top-3 w-4 h-4 text-gray-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search conversations..."
              className="w-full pl-10 pr-4 py-2 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-brand-blue focus:border-transparent outline-none text-xs font-medium shadow-sm"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-gray-50">
          {loadingChats ? (
            <div className="p-12 flex justify-center">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-brand-red"></div>
            </div>
          ) : filteredChats.length === 0 ? (
            <div className="p-12 text-center text-gray-500 font-medium">
              <MessageSquare className="w-10 h-10 mx-auto mb-3 text-gray-300" />
              <p>No conversations found.</p>
            </div>
          ) : (
            filteredChats.map(chat => {
              const other = chat.otherUser;
              const isActive = activeChatId === chat.id;
              return (
                <div
                  key={chat.id}
                  onClick={() => setActiveChatId(chat.id)}
                  className={`p-4 flex items-center gap-3 cursor-pointer transition-colors hover:bg-gray-50 ${isActive ? 'bg-brand-blue/5 border-l-4 border-brand-blue' : ''}`}
                >
                  <div className="w-12 h-12 rounded-full bg-gray-100 overflow-hidden shrink-0 shadow-sm">
                    {other?.photoURL ? (
                      <img src={other.photoURL} alt={other.displayName} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-gray-400 font-semibold">
                        {other?.displayName?.[0]?.toUpperCase() || <UserIcon className="w-5 h-5" />}
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-0.5">
                      <h4 className="font-bold text-gray-900 truncate text-sm">{other?.displayName || 'User'}</h4>
                    </div>
                    <p className="text-xs text-gray-500 truncate">{chat.lastMessage || 'Started a conversation'}</p>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Active Chat Window */}
      <div className={`flex-1 flex flex-col bg-white ${activeChatId ? 'fixed inset-0 z-50 md:static md:flex' : 'hidden md:flex'}`}>
        {activeChatId && activeChat ? (
          <>
            {/* Chat Header */}
            <div className="p-4 border-b border-gray-100 flex items-center gap-3 bg-white/95 backdrop-blur-md shadow-sm">
              <button
                onClick={() => setActiveChatId(null)}
                className="md:hidden p-2 text-gray-600 hover:bg-gray-100 rounded-xl"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div className="w-10 h-10 rounded-full bg-gray-100 overflow-hidden shrink-0 shadow-sm">
                {activeChat.otherUser?.photoURL ? (
                  <img src={activeChat.otherUser.photoURL} alt={activeChat.otherUser.displayName} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-gray-400 font-semibold">
                    {activeChat.otherUser?.displayName?.[0]?.toUpperCase() || <UserIcon className="w-4 h-4" />}
                  </div>
                )}
              </div>
              <div>
                <h3 className="font-bold text-gray-900">{activeChat.otherUser?.displayName || 'User'}</h3>
                <p className="text-xs text-gray-500">@{activeChat.otherUser?.username} • {activeChat.otherUser?.university || 'IILM University'}</p>
              </div>
            </div>

            {/* Messages List */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-gray-50/50">
              {loadingMessages ? (
                <div className="flex justify-center p-8">
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-brand-red"></div>
                </div>
              ) : messages.length === 0 ? (
                <div className="text-center p-12 text-gray-400 text-sm">
                  Send a message to start coordinating recovery!
                </div>
              ) : (
                messages.map(msg => {
                  const isMe = msg.senderId === user?.uid;
                  return (
                    <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                      <div className={`max-w-[75%] rounded-2xl px-4 py-2.5 text-sm ${isMe ? 'bg-brand-blue-dark text-white rounded-br-none shadow-sm' : 'bg-white text-gray-900 border border-gray-100 rounded-bl-none shadow-sm'}`}>
                        {msg.text}
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Message Input */}
            <form onSubmit={handleSendMessage} className="p-3 bg-white border-t border-gray-100 flex gap-2">
              <input
                type="text"
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                placeholder="Type a message..."
                className="flex-1 px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-gray-900 focus:border-transparent outline-none text-sm font-medium"
              />
              <button
                type="submit"
                disabled={!newMessage.trim()}
                className="bg-brand-blue-dark text-white p-3 rounded-xl hover:bg-brand-blue transition-colors disabled:opacity-50 shadow-sm"
              >
                <Send className="w-5 h-5" />
              </button>
            </form>
          </>
        ) : (
          <div className="flex-1 bg-white" />
        )}
      </div>
    </div>
  );
}
