import "./styles/LiveFootage.css";

// Add or remove camera objects here to change the number of feed, edit the camera id in the /api/camera/[ID]/video
const CAMERAS = [                           
  { id: 1, label: "Camera 1", stream: "/api/camera/0/video" },
  { id: 2, label: "Camera 2", stream: "/api/camera/1/video" },
  { id: 3, label: "Camera 2", stream: "/api/camera/2/video" },
  { id: 4, label: "Camera 2", stream: "/api/camera/3/video" },
  { id: 5, label: "Camera 2", stream: "/api/camera/4/video" },
  { id: 6, label: "Camera 2", stream: "/api/camera/5/video" },

];

function CameraFeed({ label, stream }) {
  return (
    <div className="camera-feed">
      <div className="camera-feed__header">
        <span className="camera-feed__dot" />
        <span className="camera-feed__label">{label}</span>
      </div>
      <div className="camera-feed__viewport">
        <video
          src={stream}
          className="camera-feed__img"
          autoPlay
          loop
          muted
          controls
          onError={(e) => {
            e.target.style.display = "none";
            e.target.nextSibling.style.display = "flex";
          }}
        />
        <div className="camera-feed__offline">FEED UNAVAILABLE</div>
      </div>
    </div>
  );
}

export default function LiveFootage() {
  return (
    <div className="page">
      <h1 className="page__title">Live Footage</h1>
      <p className="page__subtitle">CCTV MONITORING — {CAMERAS.length} FEEDS ACTIVE</p>
      <div className="camera-grid">
        {CAMERAS.map((cam) => (
          <CameraFeed key={cam.id} label={cam.label} stream={cam.stream} />
        ))}
      </div>
    </div>
  );
}