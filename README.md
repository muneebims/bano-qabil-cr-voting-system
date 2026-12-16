<div align="center">

# 🗳️ HITMS Voting System

### A cloud-connected web platform for managing student elections

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Open%20Website-0EA5E9?style=for-the-badge&logo=vercel&logoColor=white)](https://hitms-voting-system.vercel.app/)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Firebase](https://img.shields.io/badge/Firebase-12-FFCA28?style=for-the-badge&logo=firebase&logoColor=black)](https://firebase.google.com/)
[![Vite](https://img.shields.io/badge/Vite-6-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vite.dev/)

**A digital election experience built for the HITMS student community.**

[Live Website](https://hitms-voting-system.vercel.app/) · [Developer LinkedIn](https://www.linkedin.com/in/muneebims)

</div>

---

## 📸 Live Project Preview

<p align="center">
  <img src="docs/voting-dashboard.png" alt="HITMS Voting System dashboard showing election progress and winner announcement" width="100%" />
</p>

> The image is a demonstration screenshot of a completed election. The displayed election title, vote limit, candidate name, and vote totals are example election data and may differ from the live election.

## ✨ About the Project

**HITMS Voting System** is a web application developed as a Web Technology Theory academic project. It provides a digital interface for student elections, allowing students to review candidates, submit a vote using a HITMS Student ID, and check their voting status. The administrator interface provides tools for managing election settings, candidates, and election records.

The election title and position are configurable in the application; the supplied screenshot shows an **AWS President Voting** demonstration.

## 🚀 Key Features

### 🧑‍🎓 Student Voting
- View the active election and its current status.
- Browse candidate profiles and manifestos.
- Enter a HITMS Student ID and validate its format (4–15 alphanumeric characters).
- Check existing voting records before accepting another vote for the same student ID.
- Submit a vote and receive an application-generated receipt code.
- Check whether a student ID has already voted.
- View the winner announcement or a tie result after the election completes.

### 🛠️ Admin Dashboard
- Sign in using Google Authentication through Firebase.
- Add, edit, and remove candidates.
- Manage candidate profile information and images.
- Configure election title, position, and maximum vote count.
- Pause or resume an election.
- View election statistics and voting records.
- Review election history and manage election resets.

### ⚡ Cloud Functionality
- Store election and voting data in Cloud Firestore.
- Receive synchronized data updates through Firestore real-time listeners.
- Use Firestore transactions in the vote-submission workflow.
- Enforce the configured election vote limit in the application workflow.
- Apply Firestore Security Rules to database access.

## 🧰 Technology Stack

| Technology | Purpose |
|---|---|
| React 19 | Component-based user interface |
| TypeScript | Typed application logic and data models |
| Tailwind CSS 4 | UI styling |
| Vite 6 | Development server and production build |
| Firebase Authentication | Administrator sign-in |
| Cloud Firestore | Cloud database and real-time data updates |
| Lucide React | Interface icons |
| Motion | UI animations |
| Canvas Confetti | Winner celebration effect |

## 🔄 Voting Workflow

```mermaid
flowchart TD
    A[Open voting website] --> B[Browse candidates]
    B --> C[Select a candidate]
    C --> D[Enter HITMS Student ID]
    D --> E{ID format valid?}
    E -- No --> F[Show validation message]
    E -- Yes --> G[Check existing voting record]
    G --> H{Already voted?}
    H -- Yes --> I[Reject duplicate submission]
    H -- No --> J[Submit vote through Firestore transaction]
    J --> K[Save voting record and receipt code]
    K --> L[Update election data]
    L --> M[Show confirmation and updated status]
```

## 🏗️ High-Level Architecture

```mermaid
flowchart LR
    S[Student / Admin] --> B[Web Browser]
    B --> R[React + TypeScript]
    R --> A[Firebase Authentication<br/>Admin sign-in]
    R <--> F[Cloud Firestore<br/>Election and voting data]
    F --> L[Real-time listeners]
    L --> R
```

## 💻 Run Locally

### Prerequisites
- Node.js (LTS recommended)
- npm
- A Firebase project with Cloud Firestore enabled
- Firebase Authentication with Google sign-in configured if using the admin login

### 1. Clone the repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd YOUR_REPOSITORY_FOLDER
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure Firebase

The app reads its Firebase web configuration from `firebase-applet-config.json` in the project root. Create or update that file using your own Firebase project's web-app configuration and the property names expected by `src/firebase.ts`:

```json
{
  "projectId": "YOUR_PROJECT_ID",
  "appId": "YOUR_APP_ID",
  "apiKey": "YOUR_FIREBASE_WEB_API_KEY",
  "authDomain": "YOUR_PROJECT_ID.firebaseapp.com",
  "firestoreDatabaseId": "(default)",
  "storageBucket": "YOUR_STORAGE_BUCKET",
  "messagingSenderId": "YOUR_MESSAGING_SENDER_ID"
}
```

Enable the Firebase services used by the application and review `firestore.rules` before deploying your own instance. Never commit service-account JSON files, private keys, or other server-side secrets. Firebase web API keys are client configuration, but access must be protected with correctly configured Firebase Security Rules and provider restrictions.

### 4. Start the development server

```bash
npm run dev
```

Open `http://localhost:3000` in your browser.

### 5. Build for production

```bash
npm run build
```

Other available commands:

```bash
npm run preview
npm run lint
```

## 🔐 Security Notes & Project Limitations

This is an academic demonstration project, not a certified election platform. It should not be used for a high-stakes real election without independent security, privacy, and authorization reviews.

- Student ID format validation checks the shape of an entered ID; it is not, by itself, proof of a student's identity. Institutional identity verification depends on the authorized-student data and its administration.
- The current voting data model stores student identifiers alongside candidate selections. Do not describe the current implementation as providing anonymous ballots.
- The generated receipt is an application receipt code. It is not encryption or a cryptographic proof of an anonymous vote.
- Review Firestore Security Rules, administrator authorization, and all database write paths before using real student data.
- Use synthetic data in public demonstrations and repositories.

## 🎓 Academic Project Details

| Detail | Information |
|---|---|
| Project | HITMS Voting System |
| Student | **Muhammad Muneeb** |
| Roll Number | **24BSSW062** |
| Class | **SE02** |
| Subject | Web Technology (Theory) |
| Instructor | Miss Saba Nisar |
| Institution | Hyderabad Institute for Technology and Management Sciences (HITMS) |

## 👨‍💻 Developer

**Muhammad Muneeb** — Software Engineering Student

- LinkedIn: [linkedin.com/in/muneebims](https://www.linkedin.com/in/muneebims)
- Live Project: [hitms-voting-system.vercel.app](https://hitms-voting-system.vercel.app/)

---

<div align="center">

**Built as a hands-on exploration of modern frontend development, Firebase, and digital election workflows.**

⭐ If you find this project interesting, consider starring the repository.

</div>
