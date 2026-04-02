import "./styles/DataTable.css";

export default function DataTable({ title, columns, data, loading, error }) {
  return (
    <div className="datatable">
      {title && <h2 className="datatable__title">{title}</h2>}

      {loading && <p className="datatable__state">Loading...</p>}
      {error   && <p className="datatable__state datatable__state--error">{error}</p>}

      {!loading && !error && (
        <div className="datatable__wrapper">
          <table className="datatable__table">
            <thead>
              <tr>
                {columns.map((col) => (
                  <th key={col.key} className="datatable__th">
                    {col.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.length === 0 ? (
                <tr>
                  <td colSpan={columns.length} className="datatable__empty">
                    No data found.
                  </td>
                </tr>
              ) : (
                data.map((row, i) => (
                  <tr key={i} className="datatable__row">
                    {columns.map((col) => (
                      <td key={col.key} className="datatable__td">
                        {col.render ? col.render(row[col.key], row) : row[col.key]}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}