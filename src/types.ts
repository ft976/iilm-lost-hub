export interface User {
  uid: string;
  displayName: string;
  username: string;
  photoURL?: string;
  university?: string;
  course?: string;
  semester?: string;
  followers?: string[];
  following?: string[];
  createdAt: any;
  updatedAt: any;
}

export type PostType = 'LOST' | 'FOUND';
export type PostStatus = 'OPEN' | 'RECOVERED';

export interface Post {
  id: string;
  type: PostType;
  authorId: string;
  title: string;
  category: string;
  description: string;
  location: string;
  date: string;
  time?: string;
  mediaUrl?: string;
  mediaType?: 'image' | 'video';
  status: PostStatus;
  createdAt: any;
  updatedAt: any;
}

export interface Comment {
  id: string;
  authorId: string;
  text: string;
  createdAt: any;
}

export interface Chat {
  id: string;
  participantIds: string[];
  lastMessage?: string;
  lastMessageTime?: any;
  createdAt: any;
  updatedAt: any;
}

export interface Message {
  id: string;
  senderId: string;
  text: string;
  createdAt: any;
}
