import { useEffect, useRef, useState } from 'react';

export default function WebcamPreview({ userName }) {
  const videoRef = useRef(null);
  const [camOn, setCamOn]   = useState(false);
  const [error, setError]   = useState(false);

  useEffect(() => {
    navigator.mediaDevices?.getUserMedia({ video: true })
      .then(stream => {
        if (videoRef.current) videoRef.current.srcObject = stream;
        setCamOn(true);
      })
      .catch(() => setError(true));

    return () => {
      if (videoRef.current?.srcObject) {
        videoRef.current.srcObject.getTracks().forEach(t => t.stop());
      }
    };
  }, []);

  return (
    <div className="relative w-full aspect-video rounded-2xl overflow-hidden bg-dark-200 border border-white/10">
      {camOn
        ? <video ref={videoRef} autoPlay muted playsInline className="w-full h-full object-cover scale-x-[-1]" />
        : (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-gray-500">
            <div className="w-14 h-14 rounded-full bg-primary-500/20 flex items-center justify-center text-xl font-bold text-primary-400">
              {userName?.charAt(0).toUpperCase()}
            </div>
            <p className="text-xs">{error ? 'Camera unavailable' : 'Starting camera...'}</p>
          </div>
        )
      }
      <div className="absolute bottom-2 left-2 flex items-center gap-1.5 bg-black/60 rounded-full px-2 py-1">
        <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
        <span className="text-xs text-white">{userName || 'You'}</span>
      </div>
    </div>
  );
}
