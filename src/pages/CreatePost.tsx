import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { db, storage, handleFirestoreError, OperationType } from '../lib/firebase';
import { useAuth } from '../AuthProvider';
import { PostType, Post } from '../types';
import { Image as ImageIcon, Video, X } from 'lucide-react';

const CATEGORIES = [
  'Electronics', 'Bags', 'Wallets', 'Keys', 'Books', 
  'ID/Cards', 'Clothing', 'Accessories', 'Stationery', 
  'Personal items', 'Other'
];

const LOCATIONS = [
  'Library', 'Hostel', 'Cafeteria', 'Parking', 'Academic Block', 
  'Auditorium', 'Sports Ground', 'Reception', 'Lab', 'Classroom', 'Other'
];

export default function CreatePost() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [type, setType] = useState<PostType>('LOST');
  
  const [mediaFile, setMediaFile] = useState<File | null>(null);
  const [mediaPreview, setMediaPreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!file.type.startsWith('image/')) {
        alert("Only image uploads are allowed (e.g. PNG, JPG, JPEG, WEBP).");
        if (fileInputRef.current) fileInputRef.current.value = '';
        return;
      }
      if (file.size > 5 * 1024 * 1024) { // 5MB limit
        alert("Image file size exceeds the 5MB limit. Please upload a smaller image.");
        if (fileInputRef.current) fileInputRef.current.value = '';
        return;
      }
      
      // Clean up previous preview url if it was an object URL
      if (mediaPreview && mediaPreview.startsWith('blob:')) {
        URL.revokeObjectURL(mediaPreview);
      }
      
      setMediaFile(file);
      setMediaPreview(URL.createObjectURL(file));
    }
  };

  const clearMedia = () => {
    if (mediaPreview && mediaPreview.startsWith('blob:')) {
      URL.revokeObjectURL(mediaPreview);
    }
    setMediaFile(null);
    setMediaPreview(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const [statusText, setStatusText] = useState('Publishing your post...');

  const compressToSmallBase64 = (file: File): Promise<string> => {
    return new Promise((resolve) => {
      const img = new Image();
      const objectUrl = URL.createObjectURL(file);
      img.src = objectUrl;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX_WIDTH = 450;
        const MAX_HEIGHT = 450;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > MAX_WIDTH) {
            height *= MAX_WIDTH / width;
            width = MAX_WIDTH;
          }
        } else {
          if (height > MAX_HEIGHT) {
            width *= MAX_HEIGHT / height;
            height = MAX_HEIGHT;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, width, height);
        
        const dataUrl = canvas.toDataURL('image/jpeg', 0.55);
        URL.revokeObjectURL(objectUrl);
        resolve(dataUrl);
      };
      img.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        resolve('');
      };
    });
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!user) {
      alert("You must be logged in to create a post.");
      return;
    }
    
    setLoading(true);
    setStatusText('Preparing post...');
    const formData = new FormData(e.currentTarget);
    const postId = crypto.randomUUID();
    
    let finalMediaUrl: string | undefined = undefined;
    let mediaType: 'image' | undefined = undefined;

    if (mediaFile) {
      mediaType = 'image';
      try {
        setStatusText('Optimizing image for instant publishing...');
        finalMediaUrl = await compressToSmallBase64(mediaFile);
      } catch (storageErr) {
        console.error("Image optimization failed:", storageErr);
        alert("Unable to process the selected image. Please try another image file.");
        setLoading(false);
        return;
      }
    }

    try {
      setStatusText('Syncing post details with LostHub IILM Network...');
      const postData: any = {
        id: postId,
        type,
        authorId: user.uid,
        title: (formData.get('title') as string || '').trim(),
        category: (formData.get('category') as string || '').trim(),
        description: (formData.get('description') as string || '').trim(),
        location: (formData.get('location') as string || '').trim(),
        date: (formData.get('date') as string || new Date().toISOString().split('T')[0]),
        status: 'OPEN',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      const timeVal = formData.get('time') as string;
      if (timeVal) {
        postData.time = timeVal;
      }

      if (finalMediaUrl) {
        postData.mediaUrl = finalMediaUrl;
        postData.mediaType = mediaType;
      }

      await setDoc(doc(db, 'posts', postId), postData);
      navigate('/');
    } catch (error) {
      console.error("Create post error:", error);
      handleFirestoreError(error, OperationType.CREATE, `posts/${postId}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative p-4 sm:p-6 pb-20">
      {loading && (
        <div className="fixed inset-0 z-50 bg-white/80 backdrop-blur-sm flex flex-col items-center justify-center gap-4">
          <div className="w-12 h-12 border-4 border-gray-900 border-t-transparent rounded-full animate-spin"></div>
          <div className="text-center">
            <p className="text-base font-bold text-gray-900">{statusText}</p>
            <p className="text-xs text-gray-500 mt-1">Please wait while we sync to the campus network.</p>
          </div>
        </div>
      )}

      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Create Post</h1>
        <p className="text-gray-500">Report a lost or found item to the campus network.</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="bg-gray-50 p-1.5 rounded-2xl flex gap-1 mb-8">
          <button
            type="button"
            onClick={() => setType('LOST')}
            className={`flex-1 py-2.5 px-4 rounded-xl text-sm font-semibold transition-all ${
              type === 'LOST' 
                ? 'bg-white text-brand-red shadow-sm border border-gray-100' 
                : 'text-gray-500 hover:text-gray-900 border border-transparent'
            }`}
          >
            🔴 I Lost Something
          </button>
          <button
            type="button"
            onClick={() => setType('FOUND')}
            className={`flex-1 py-2.5 px-4 rounded-xl text-sm font-semibold transition-all ${
              type === 'FOUND' 
                ? 'bg-white text-brand-blue shadow-sm border border-gray-100' 
                : 'text-gray-500 hover:text-gray-900 border border-transparent'
            }`}
          >
            🟢 I Found Something
          </button>
        </div>

        <div className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Item Title *</label>
            <input
              required
              name="title"
              type="text"
              placeholder="e.g. Black AirPods Pro"
              className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-gray-900 focus:border-transparent outline-none transition-all"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Category *</label>
              <select required name="category" className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-gray-900 focus:border-transparent outline-none transition-all appearance-none">
                <option value="">Select...</option>
                {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Location *</label>
              <select required name="location" className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-gray-900 focus:border-transparent outline-none transition-all appearance-none">
                <option value="">Select...</option>
                {LOCATIONS.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Date *</label>
              <input required name="date" type="date" className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-gray-900 focus:border-transparent outline-none transition-all" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Approx. Time</label>
              <input name="time" type="time" className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-gray-900 focus:border-transparent outline-none transition-all" />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Description *</label>
            <textarea
              required
              name="description"
              rows={4}
              placeholder="Provide identifying details, brand, color, etc."
              className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-gray-900 focus:border-transparent outline-none transition-all resize-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Media (Optional)</label>
            
            {mediaPreview ? (
              <div className="relative rounded-2xl overflow-hidden border border-gray-200 bg-gray-50 aspect-video flex items-center justify-center group">
                <button
                  type="button"
                  onClick={clearMedia}
                  className="absolute top-2 right-2 p-2 bg-black/50 hover:bg-black/70 text-white rounded-full backdrop-blur-sm transition-all opacity-0 group-hover:opacity-100 z-10"
                >
                  <X className="w-4 h-4" />
                </button>
                <img src={mediaPreview} alt="Preview" className="w-full h-full object-contain" />
              </div>
            ) : (
              <div
                onClick={() => fileInputRef.current?.click()}
                className="w-full border-2 border-dashed border-gray-200 hover:border-brand-blue bg-gray-50 hover:bg-brand-blue/5 rounded-2xl p-8 flex flex-col items-center justify-center gap-3 cursor-pointer transition-all"
              >
                <div className="flex items-center gap-4 text-gray-400">
                  <ImageIcon className="w-8 h-8" />
                </div>
                <p className="text-sm font-medium text-gray-600">Click to upload an image</p>
                <p className="text-xs text-gray-400">Supports JPG, PNG, WEBP (Max 5MB)</p>
              </div>
            )}
            
            <input
              type="file"
              accept="image/*"
              className="hidden"
              ref={fileInputRef}
              onChange={handleFileChange}
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-brand-blue-dark text-white py-4 px-4 rounded-xl font-bold hover:bg-brand-blue transition-colors disabled:opacity-50 mt-8 shadow-md"
        >
          {loading ? 'Posting...' : `Post as ${type === 'LOST' ? 'Lost' : 'Found'}`}
        </button>
      </form>
    </div>
  );
}
