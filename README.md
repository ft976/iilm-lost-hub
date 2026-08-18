# 📍 LostHub IILM

<p align="center">
  <img src="./src/assets/images/logo.jpg" alt="LostHub Logo" width="120px" style="border-radius: 24px; box-shadow: 0 4px 20px rgba(0,0,0,0.1); margin-bottom: 16px;" />
</p>

<p align="center">
  <strong>The ultimate high-speed student companion portal built exclusively for IILM University.</strong>
</p>

<p align="center">
  <a href="https://github.com/ft976"><img src="https://img.shields.io/badge/Developer-Rehan97-black?style=for-the-badge&logo=github" alt="Developer Rehan97" /></a>
  <img src="https://img.shields.io/badge/Framework-React_19_|_Vite-blue?style=for-the-badge" alt="React 19 / Vite" />
  <img src="https://img.shields.io/badge/Database-Firebase_Firestore-orange?style=for-the-badge&logo=firebase" alt="Firebase" />
</p>

---

## 🌟 Overview

**LostHub IILM** is a highly polished, production-grade lost and found bulletin board and real-time chat solution tailored specifically for the **IILM University** student body. 

Created with speed, visual balance, and modern performance standards in mind, the platform eliminates the friction of missing campus belongings. It enables students to report missing assets, track postings from students they follow in real-time, negotiate safe returns through direct messaging, and maintain full profile authenticity via school-verified logins.

---

## 🎨 Visual Identity & Layouts

Here is an architectural wireframe view of the primary layouts implemented:

### 📱 1. Feed Dashboard & Post Detail
```
+-------------------------------------------------------------+
|  LostHub IILM [Info] [🔔]                                    |
+-------------------------------------------------------------+
|  [🔍 Search and filter items...]                            |
+-------------------------------------------------------------+
|  +-------------------------------------------------------+  |
|  |  👤 John Doe • Just Now                               |  |
|  |  🏷️ LOST: Black Leather Wallet                         |  |
|  |  📍 Location: Block A Cafeteria                       |  |
|  |  💬 Comments (3)                    [Message Owner]   |  |
|  +-------------------------------------------------------+  |
+-------------------------------------------------------------+
```

### 💬 2. Real-time Peer Inbox (Chat)
```
+-------------------------------------------------------------+
|  💬 Inbox: Chatting with Rehan97                            |
+-------------------------------------------------------------+
|  [Rehan]: Hey John! I found your keys near the library.      |
|  [John]: Oh thank goodness! Can we meet at Block C lobby?    |
|  [Rehan]: Sure, see you there at 2 PM.                       |
+-------------------------------------------------------------+
|  [ Type message here...                         ] [ Send ]  |
+-------------------------------------------------------------+
```

---

## 🚀 Core Features

- **🛡️ Verified Student Auth**: Accounts are linked to school-issued credentials. Strict `emailVerified` validations ensure absolute platform safety.
- **⚡ Follower-Driven Updates**: Listen dynamically to new lost or found reports posted by the campus members you follow in real-time.
- **💬 Direct Peer-to-Peer Messaging**: Built-in chat channel enables direct, private, and instantaneous resolution without exposing telephone numbers.
- **📊 Real-time Comment Sections**: Ask questions directly below posts with reactive, instantaneous, dynamic counter bubbles representing current feedback counts.
- **🔍 Advanced Multi-Filter Search**: Lightning-fast keyword matches coupled with instant location and category selectors.
- **⏳ 50-Day Safety Archiver**: Automated cleanup cycles keep student bulletins clear and highly reliable.

---

## 📂 Project Directory Structure

```
├── .env.example                  # Environment configuration example
├── vercel.json                   # Vercel SPA redirect configurations
├── firebase-applet-config.json   # Direct client connection credentials
├── firestore.rules               # Strict user-role & auth database security rules
├── src/
│   ├── App.tsx                   # React 19 router definition
│   ├── AuthProvider.tsx          # Real-time auth context and persistence
│   ├── types.ts                  # Shared data models and interfaces
│   ├── pages/
│   │   ├── Home.tsx              # Dynamic lost & found feeds
│   │   ├── Search.tsx            # Multi-parameter campus queries
│   │   ├── CreatePost.tsx        # Rich post builder (images/videos)
│   │   ├── Inbox.tsx             # Peer-to-peer messaging
│   │   ├── Info.tsx              # Dynamic terms, standards, & developer spotlight
│   │   └── Profile.tsx           # Student dashboard and follow network
│   ├── components/
│   │   ├── Layout.tsx            # Desktop Sidebar & sticky Mobile headers
│   │   ├── PostCard.tsx          # Post layout with dynamic comment counts
│   │   └── CommentSection.tsx    # Live subcollection comment streams
```

---

## 🛠️ Vercel Deployment & Firebase Connection Setup

Deploying LostHub IILM to Vercel takes less than 2 minutes!

### 1. Push Project Code to GitHub
Ensure all folders are committed and pushed to your public/private GitHub repository:
```bash
git init
git add .
git commit -m "feat: initial commit for vercel deployment"
git branch -M main
git remote add origin https://github.com/your-username/your-repository.git
git push -u origin main
```

### 2. Connect & Build on Vercel
1. Go to [Vercel](https://vercel.com/) and click **Add New** > **Project**.
2. Select your imported GitHub repository.
3. Vercel automatically configures the **Vite** builder environment:
   - **Framework Preset**: `Vite`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
4. Click **Deploy**.

### 3. Whitelist Vercel Domain in Firebase Console (CRITICAL)
Firebase strictly limits login actions to approved host domains. If your Vercel URL is not registered, **logins will fail on the live website**.

1. Open your [Firebase Console](https://console.firebase.google.com/).
2. Select your project: **`gen-lang-client-0573851120`**.
3. Go to **Build** > **Authentication** > **Settings** tab.
4. On the left list, click **Authorized Domains**.
5. Click **Add Domain** and insert your Vercel deployment URL (e.g., `your-app.vercel.app` - *do not include https://*).
6. Click **Add**. Log in, verify your email, and start reporting!

---

## 💡 Developer Spotlight

This platform was designed and engineered with deep technical craft by:

### **Rehan Ahmad (Rehan97)**
*Lead Full Stack Engineer • IILM University Companion Portals*

<p align="left">
  <a href="https://www.linkedin.com/in/rehan-ahmad-863386382?utm_source=share_via&utm_content=profile&utm_medium=member_android" target="_blank">
    <img src="https://img.shields.io/badge/LinkedIn-0077B5?style=for-the-badge&logo=linkedin&logoColor=white" alt="LinkedIn" />
  </a>
  <a href="https://github.com/ft976" target="_blank">
    <img src="https://img.shields.io/badge/GitHub-100000?style=for-the-badge&logo=github&logoColor=white" alt="GitHub" />
  </a>
</p>

> *"I engineered LostHub IILM to solve the visual clutter and search delays of traditional social group lost reports. Leveraging real-time reactive streams and student-verified accounts, we've created a rapid campus companion platform students can trust."*

---

<p align="center">
  Developed under Apache-2.0 License • 2026 LostHub IILM
</p>
