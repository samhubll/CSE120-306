# CSE 120 - React Frontend (Vite)

  

This is the frontend application for the CSE 120 project, designed to handle UI components and interface with the project backend.

  

---

  

## 🚀 Getting Started

  

Follow these steps to get your local development environment running.

  

### Prerequisites

- **Node.js**: Ensure you have Node.js (LTS) installed.

- **Terminal Location**: All commands must be run from within the `my-react-app` directory.

  

### Installation

  

1. Navigate to the project folder:

   cd my-react-app

  

2. Install dependencies (this will sync with the existing package-lock.json):

   npm install

  

### Development

To start the local development server with Hot Module Replacement (HMR):

  

   npm run dev

  

Once started, the app will be available at [http://localhost:5173.](http://localhost:5173. "http://localhost:5173.")

  

---

  

## 🛠️ Project Tech Stack

* **Vite**: Build tool providing a significantly faster development experience than CRA.

* **React 18**: The core UI library.

* **React Router DOM**: Handles client-side routing and navigation (Login, Dashboard, etc.).

* **ESLint (Flat Config)**: Enforces code quality and React best practices.

  

---

  

## 📝 Configuration & Rules

* **ESLint**: Configured to ignore the dist folder and enforce rules on .js and .jsx files.

* **Fast Refresh**: Uses @vitejs/plugin-react (Babel-based) for instant UI updates.

* **Imports**: If you see a "Failed to resolve import" error, the library is likely missing from package.json. Use npm install <package-name> to add it.

  

---

  

## ⚠️ Troubleshooting

* **ENOENT (File Not Found)**: This usually happens if you try to run npm commands in the root CSE 120 folder instead of my-react-app.

* **Ghost Modules**: If you accidentally ran npm install in the root directory, manually delete the node_modules folder and package-lock.json from the root to keep the workspace clean.