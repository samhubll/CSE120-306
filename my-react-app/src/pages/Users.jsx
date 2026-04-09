import { useEffect, useState } from "react";
import DataTable from "../components/DataTable";

const COLUMNS = (darkMode) => [
  { key: "id", label: "ID" },
  { key: "username", label: "Username" },
  {
    key: "is_admin",
    label: "Role",
    render: (val) => (
      <span style={{
        background: val ? "rgba(59, 130, 246, 0.2)" : darkMode ? "rgba(255, 255, 255, 0.1)" : "rgba(0, 0, 0, 0.05)",
        color: val ? "#70b1ff" : darkMode ? "#ccc" : "#555",
        padding: "4px 12px",
        borderRadius: "20px",
        fontSize: "12px",
        fontWeight: 600,
        border: val ? "1px solid rgba(59, 130, 246, 0.5)" : "1px solid rgba(255, 255, 255, 0.2)"
      }}>
        {val ? "Admin" : "User"}
      </span>
    ),
  },
];

export default function Users({ user, darkMode }) {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/users", { credentials: "include" })
      .then((r) => r.json())
      .then((d) => {
        if (d.users) setData(d.users);
        else setError(d.message || "Failed to load users");
      })
      .catch(() => setError("Could not connect to server"))
      .finally(() => setLoading(false));
  }, []);

  const handleToggleRole = async (row) => {
    try {
      const response = await fetch(`/api/users/${row.id}/toggle-admin`, {
        method: "POST",
        credentials: "include",
      });
      const d = await response.json();
      if (d.success) {
        setData((prev) =>
          prev.map((u) => u.id === row.id ? { ...u, is_admin: !u.is_admin } : u)
        );
      }
    } catch {
      setError("Could not connect to server");
    }
  };

  const handleDeleteUser = async (row) => {
    if (!window.confirm(`Delete user "${row.username}"?`)) return;
    try {
      const response = await fetch(`/api/users/${row.id}`, {
        method: "DELETE",
        credentials: "include",
      });
      const d = await response.json();
      if (d.success) {
        setData((prev) => prev.filter((u) => u.id !== row.id));
      }
    } catch {
      setError("Could not connect to server");
    }
  };

  return (
    <div className="page" style={{ padding: "20px", minHeight: "100vh" }}>
      <style>{`
        /* Target the exact class names from your DataTable.js */
        
        .datatable {
          background-color: ${darkMode ? "#161b22" : "#ffffff"} !important;
          color: ${darkMode ? "#ffffff" : "#111111"} !important;
          border: 1px solid ${darkMode ? "#30363d" : "#e1e4e8"} !important;
          border-radius: 8px;
          padding: 20px;
          transition: all 0.3s ease;
        }

        /* FIXED: Added double underscore to match your component */
        .datatable__title {
          color: ${darkMode ? "#ffffff" : "#111111"} !important;
          margin-bottom: 20px !important;
        }

        .datatable__th {
          color: ${darkMode ? "#8b949e" : "#555"} !important;
          border-bottom: 1px solid ${darkMode ? "#30363d" : "#eee"} !important;
          text-align: left;
          padding: 12px;
        }

        .datatable__td {
          padding: 12px;
          border-bottom: 1px solid ${darkMode ? "#21262d" : "#f0f0f0"} !important;
          color: ${darkMode ? "#c9d1d9" : "#333"} !important;
        }

        /* Action Buttons */
        .datatable__role-btn {
          background: ${darkMode ? "#21262d" : "#f6f8fa"} !important;
          color: ${darkMode ? "#c9d1d9" : "#24292f"} !important;
          border: 1px solid ${darkMode ? "#30363d" : "#d0d7de"} !important;
          padding: 5px 10px;
          margin-right: 5px;
          border-radius: 6px;
          cursor: pointer;
          font-size: 12px;
        }

        .datatable__role-btn--delete {
          color: ${darkMode ? "#ff7b72" : "#cf222e"} !important;
        }

        .datatable__row:hover {
          background-color: ${darkMode ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.02)"} !important;
        }

        .page__title {
          color: ${darkMode ? "#ffffff" : "#111111"};
          margin-bottom: 20px;
        }
      `}</style>

      <h1 className="page__title">Users</h1>
      
      <DataTable
        title="Registered Users"
        columns={COLUMNS(darkMode)}
        data={data}
        loading={loading}
        error={error}
        currentUser={user}
        onToggleRole={handleToggleRole}
        onDeleteUser={handleDeleteUser}
      />
    </div>
  );
}