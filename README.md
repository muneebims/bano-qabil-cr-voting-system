<div align="center">

# 🗳️ HITMS Student Voting System

### A cloud-powered digital platform for managing student elections

![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Firebase](https://img.shields.io/badge/Firebase-Cloud_Firestore-FFCA28?style=for-the-badge&logo=firebase&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-6-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![Status](https://img.shields.io/badge/Project-Academic%20%7C%20Web%20Technology-0EA5E9?style=for-the-badge)

**One platform. One ballot. A simpler election experience.**

[Overview](#-overview) · [Features](#-features) · [Tech Stack](#-technology-stack) · [Getting Started](#-getting-started) · [Project Structure](#-project-structure)

</div>

---

## 📸 Project Preview

<p align="center">
  <img src="docs/voting-dashboard.webp" alt="HITMS Student Voting System election dashboard showing the closed election and winner announcement" width="100%" />
</p>

> The screenshot shows an example completed election state. Candidate names, vote totals, and the election limit are data from that demonstration—not permanent project defaults.

## ✨ Overview

**HITMS Student Voting System** is a web application built to support digital student elections. It provides a public-facing election interface where students can explore candidates, review their manifestos, submit a vote using a Student ID, and check their voting status. An administrator interface supports election configuration and candidate management.

The application uses **React and TypeScript** for the user interface and **Firebase Authentication and Cloud Firestore** for administrator sign-in and cloud data storage. Firestore listeners keep election information synchronized across connected clients.

## 🚀 Features

### 🧑‍🎓 Student Experience

- **Election landing page** — view the current election and its status.
- **Candidate profiles** — browse candidates and their details.
- **Candidate manifestos** — read a candidate's manifesto before voting.
- **Student ID validation** — accepts alphanumeric IDs containing 4–15 characters.
- **Vote submission** — cast a vote for a listed candidate.
- **Duplicate-vote check** — records a Student ID against the active election and checks for an existing vote.
- **Digital receipt** — generates a receipt code after a successful vote.
- **Vote status verification** — check whether an ID has already voted.
- **Winner announcement** — displays a winner or identifies a tie when the election is complete.

### 🛠️ Administrator Tools

- Google sign-in through Firebase Authentication.
- Administrator authorization checks.
- Add, edit, and remove candidates.
- Manage candidate images and profile information.
- Configure election title, position, and maximum vote count.
- Pause and resume an election.
- Review voting records and election statistics.
- View archived election history.
- Reset/start a new election through the admin workflow.

### ⚡ Cloud & Reliability

- Cloud Firestore data storage.
- Real-time updates using Firestore `onSnapshot` listeners.
- Firestore transactions for vote submission.
- Election vote-limit enforcement.
- Firestore Security Rules for data validation and access control.
- Browser-side image compression utilities for candidate images.

## 🧰 Technology Stack

| Technology | Role in the project |
|---|---|
| React 19 | Component-based user interface |
| TypeScript | Typed application logic and data models |
| Tailwind CSS 4 | Styling and responsive interface design |
| Vite 6 | Development server and production build tooling |
| Firebase Authentication | Google sign-in for administrators |
| Cloud Firestore | Cloud database, election records, and live synchronization |
| Lucide React | Interface icons |
| Motion | UI animation |
| Canvas Confetti | Winner celebration effect |

## 🔄 How Voting Works

```mermaid
flowchart TD
    A[Open the election website] --> B[Browse candidates and manifestos]
    B --> C[Select a candidate]
    C --> D[Enter Student ID]
    D --> E{Student ID format valid?}
    E -- No --> F[Show validation message]
    E -- Yes --> G[Check existing voter record]
    G --> H{Already voted?}
    H -- Yes --> I[Reject duplicate vote]
    H -- No --> J[Run Firestore transaction]
    J --> K[Record voter and vote audit entry]
    K --> L[Update election vote totals]
    L --> M[Generate digital receipt]
    M --> N[Refresh election status and results]
```

## 🏗️ High-Level Architecture

```mermaid
flowchart LR
    U[Student / Admin] --> W[Web Browser]
    W --> R[React + TypeScript]
    R --> FA[Firebase Authentication\nAdmin sign-in]
    R --> FS[Cloud Firestore\nElection and voting data]
    FS --> RT[Real-time listeners]
    RT --> R
```

The React application communicates with Firebase using the Firebase client SDK. Firestore stores election data and voting records; real-time listeners deliver updates to connected clients.

## 📂 Project Structure

```text
hitms-voting-system/
├── docs/
│   └── voting-dashboard.webp
├── src/
│   ├── assets/              # Images and local assets
│   ├── components/          # Navbar, candidates, modals, admin UI, etc.
│   ├── context/             # Election state and Firebase workflows
│   ├── data/                # Initial candidates and developer profile
│   ├── utils/               # Validation, image compression, audio effects
│   ├── App.tsx              # Main application composition
│   ├── firebase.ts          # Firebase initialization
│   ├── index.css            # Global styles
│   ├── main.tsx             # React entry point
│   └── types.ts             # TypeScript types
├── firestore.rules          # Firestore security rules
├── firebase-applet-config.json
├── index.html
├── package.json
├── tsconfig.json
└── vite.config.ts
```

## 💻 Getting Started

### Prerequisites

- Node.js (LTS recommended)
- npm
- A Firebase project with Cloud Firestore enabled
- Firebase Authentication configured with Google sign-in if you want to use the administrator login

### 1. Clone the repository

```bash
git clone https://github.com/YOUR-USERNAME/YOUR-REPOSITORY.git
cd YOUR-REPOSITORY
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure Firebase

The application currently imports its Firebase settings from `firebase-applet-config.json` at the project root. Add your own Firebase web-app configuration in that file, matching the fields used by `src/firebase.ts`:

```json
{
  "projectId": "YOUR_PROJECT_ID",
  "appId": "YOUR_APP_ID",
  "apiKey": "YOUR_FIREBASE_WEB_API_KEY",
  "authDomain": "YOUR_PROJECT_ID.firebaseapp.com",
  "firestoreDatabaseId": "(default)",
  "storageBucket": "YOUR_STORAGE_BUCKET",
  "messagingSenderId": "YOUR_MESSAGING_SENDER_ID",
  "measurementId": "YOUR_MEASUREMENT_ID"
}
```

Enable the required Firebase services and configure the Firestore rules for your own project before deployment. Never commit Firebase Admin SDK service-account files, private keys, or other server secrets.

### 4. Start the development server

```bash
npm run dev
```

Vite is configured to serve the application on **port 3000**. Open:

```text
http://localhost:3000
```

### 5. Create a production build

```bash
npm run build
```

To preview the production build locally:

```bash
npm run preview
```

To run the TypeScript check:

```bash
npm run lint
```

## 🔐 Security Notes & Limitations

This project demonstrates practical voting workflows and application-level safeguards, but it should **not be treated as a certified election system** without an independent security review.

- Student ID format validation checks the structure of an entered ID. A real institutional deployment should connect this to an authoritative, maintained student roster and verify student identity.
- The current vote records include Student IDs and candidate selections. Therefore, the current data model does **not** provide anonymous ballots.
- The generated receipt code is an application receipt identifier; it should not be described as encryption or a cryptographic proof of an anonymous vote.
- Review and test Firestore Security Rules, administrator authorization, and all client-accessible database operations before using real election data.
- Do not use real student information in a public demo repository.

## 🎯 Project Context

Developed as a **Web Technology Theory** academic project at the **Hyderabad Institute for Technology and Management Sciences (HITMS)**.

| Detail | Information |
|---|---|
| Project | HITMS Student Voting System |
| Student | Muhammad Muneeb |
| Student ID | 24BSSW062 |
| Class | SE02 |
| Subject | Web Technology (Theory) |
| Instructor | Miss Saba Nisar |

## 👨‍💻 Developer

**Muhammad Muneeb**  
Software Engineering Student · HITMS

- GitHub: [@muneebims](https://github.com/muneebims)
- LinkedIn: [muhammadmuneebims](https://www.linkedin.com/in/muhammadmuneebims)

---

<div align="center">

**Built to explore modern web development, cloud databases, and digital election workflows.**

⭐ If you find this project interesting, consider starring the repository.

</div>
