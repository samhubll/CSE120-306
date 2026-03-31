export default function DamageLogs({ user }) {
  if (!user.is_admin) return <h2>Access Denied.</h2>

  return (
    <div className="page">
      <h1 className="page__title">DamageLogs</h1>
    </div>
  );
}