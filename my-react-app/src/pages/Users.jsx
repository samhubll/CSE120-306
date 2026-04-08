import { useEffect, useState } from "react";
import DataTable from "../components/DataTable";

const COLUMNS = [
  { key: "id",       label: "ID" },
  { key: "username", label: "Username" },
  {
    key: "is_admin",
    label: "Role",
    render: (val) => (
      <span style={{
        background: val ? "#e8f0fe" : "#f0f0f0",
        color:      val ? "#044FA3" : "#555",
        padding: "3px 10px",
        borderRadius: "20px",
        fontSize: "13px",
        fontWeight: 600,
      }}>
        {val ? "Admin" : "User"}
      </span>
    ),
  },
];

export default function Users({ user }) {
  const [data, setData]       = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState("");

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
      } else {
        setError(d.message || "Failed to update role");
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
    } else {
      setError(d.message || "Failed to delete user");
    }
  } catch {
    setError("Could not connect to server");
  }
};


  return (
    <div className="page">
      <h1 className="page__title">Users</h1>
      <DataTable
        title="Registered Users"
        columns={COLUMNS}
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