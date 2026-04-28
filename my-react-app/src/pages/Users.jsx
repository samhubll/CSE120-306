import { useEffect, useState } from "react";
import DataTable from "../components/DataTable";

const COLUMNS = (darkMode) => [
  { key: "id", label: "ID" },
  { key: "username", label: "Username" },
  {
    key: "is_admin",
    label: "Role",
    render: (val) => (
      <span
        style={{
          background: val
            ? "rgba(99, 102, 241, 0.2)"
            : darkMode
              ? "rgba(148, 163, 184, 0.1)"
              : "rgba(0, 0, 0, 0.05)",
          color: val ? "#818cf8" : darkMode ? "#94a3b8" : "#64748b",
          padding: "4px 12px",
          borderRadius: "20px",
          fontSize: "12px",
          fontWeight: 600,
          border: val
            ? "1px solid rgba(99, 102, 241, 0.4)"
            : "1px solid rgba(148, 163, 184, 0.2)",
        }}
      >
        {val ? "Admin" : "User"}
      </span>
    ),
  },
];

export default function Users({ user, darkMode }) {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  const colors = {
    pageBg: darkMode ? "#0f172a" : "#f8fafc",
    cardBg: darkMode ? "#1e293b" : "#ffffff",
    text: darkMode ? "#f8fafc" : "#1e293b",
    subText: darkMode ? "#94a3b8" : "#64748b",
    grid: darkMode ? "#334155" : "#e2e8f0",
    accent: "#6366f1",
    danger: darkMode ? "#ff7b72" : "#cf222e",
  };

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

  const filteredUsers = data.filter((u) =>
    `${u.id} ${u.username} ${u.is_admin ? "admin" : "user"}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const handleToggleRole = async (row) => {
    try {
      const response = await fetch(`/api/users/${row.id}/toggle-admin`, {
        method: "POST",
        credentials: "include",
      });
      const d = await response.json();

      if (d.success) {
        setData((prev) =>
          prev.map((u) =>
            u.id === row.id ? { ...u, is_admin: !u.is_admin } : u
          )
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
    <div
      className="page"
      style={{
        boxSizing: "border-box",
        padding: "20px",
        minHeight: "100vh",
        backgroundColor: colors.pageBg,
        transition: "background-color 0.3s ease",
      }}
    >
      <style>{`
        .datatable {
          background-color: ${colors.cardBg} !important;
          color: ${colors.text} !important;
          border: 1px solid ${colors.grid} !important;
          border-radius: 24px;
          padding: 30px;
          box-shadow: 0 10px 15px -3px rgba(0,0,0,0.05);
          transition: all 0.3s ease;
        }

        .datatable__title {
          color: ${colors.text} !important;
          margin-bottom: 25px !important;
          font-size: 1.5rem;
          font-weight: 700;
        }

        .datatable__th {
          color: ${colors.subText} !important;
          border-bottom: 1px solid ${colors.grid} !important;
          text-align: left;
          padding: 12px;
          font-size: 0.75rem;
          letter-spacing: 1px;
          text-transform: uppercase;
        }

        .datatable__td {
          padding: 16px 12px;
          border-bottom: 1px solid ${colors.grid} !important;
          color: ${colors.text} !important;
        }

        .datatable__role-btn {
          background: ${darkMode ? "#334155" : "#f1f5f9"} !important;
          color: ${colors.text} !important;
          border: 1px solid ${colors.grid} !important;
          padding: 6px 12px;
          margin-right: 8px;
          border-radius: 8px;
          cursor: pointer;
          font-size: 12px;
          font-weight: 600;
          transition: 0.2s;
        }

        .datatable__role-btn:hover {
          background: ${colors.accent} !important;
          color: white !important;
        }

        .datatable__role-btn--delete {
          color: ${colors.danger} !important;
        }
        
        .datatable__role-btn--delete:hover {
          background: ${colors.danger} !important;
          color: white !important;
        }

        .datatable__row:hover {
          background-color: ${
            darkMode ? "rgba(255,255,255,0.02)" : "rgba(0,0,0,0.01)"
          } !important;
        }

        .page__title {
          color: ${colors.text};
          margin: 0 0 5px 0;
          font-size: 2rem;
          font-weight: 700;
        }

        .page__subtitle {
          color: ${colors.subText};
          margin-bottom: 24px;
          font-size: 0.9rem;
        }
      `}</style>

      <h1 className="page__title">Users</h1>
      <p className="page__subtitle">
        Manage system access and user permissions
      </p>

      <input
        type="text"
        placeholder="Search users by ID, username, or role..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        style={{
          width: "100%",
          maxWidth: "420px",
          padding: "12px 14px",
          marginBottom: "20px",
          borderRadius: "10px",
          border: `1px solid ${colors.grid}`,
          backgroundColor: colors.cardBg,
          color: colors.text,
          outline: "none",
        }}
      />

      <DataTable
        title="Registered Users"
        columns={COLUMNS(darkMode)}
        data={filteredUsers}
        loading={loading}
        error={error}
        currentUser={user}
        onToggleRole={handleToggleRole}
        onDeleteUser={handleDeleteUser}
      />
    </div>
  );
}