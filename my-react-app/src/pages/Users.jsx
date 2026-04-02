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

export default function Users() {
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

  return (
    <div className="page">
      <h1 className="page__title">Users</h1>
      <DataTable
        title="Registered Users"
        columns={COLUMNS}
        data={data}
        loading={loading}
        error={error}
      />
    </div>
  );
}