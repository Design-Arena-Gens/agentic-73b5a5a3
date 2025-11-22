"use client";

import { useEffect, useRef, useState } from "react";
import ThreeWalkScene from "../components/ThreeWalkScene";

export default function Page() {
  const [isRecording, setIsRecording] = useState(false);
  const [downloadUrl, setDownloadUrl] = useState(null);
  const [isBusy, setIsBusy] = useState(false);
  const recorderRef = useRef(null);

  const handleStart = () => {
    if (!recorderRef.current) return;
    setDownloadUrl(null);
    setIsRecording(true);
    recorderRef.current.startRecording();
  };

  const handleStop = () => {
    if (!recorderRef.current) return;
    setIsRecording(false);
    recorderRef.current.stopRecording();
  };

  const handleRecorded = (blob) => {
    const url = URL.createObjectURL(blob);
    setDownloadUrl(url);
  };

  return (
    <main className="container">
      <h1>Night Street Walker</h1>
      <p className="subtitle">Generate a short video of a man walking on a street at night. Click Record to capture a few seconds and download.</p>

      <div className="controls">
        <button onClick={handleStart} disabled={isRecording || isBusy} className="btn primary">{isRecording ? "Recording..." : "Record 8s"}</button>
        <button onClick={handleStop} disabled={!isRecording} className="btn">Stop</button>
        {downloadUrl && (
          <a href={downloadUrl} download="night-street-walker.webm" className="btn success">Download Video</a>
        )}
      </div>

      <ThreeWalkScene
        ref={recorderRef}
        onRecorded={handleRecorded}
        seconds={8}
        onBusyChange={setIsBusy}
      />

      <footer>
        <small>Tip: Use Chrome for best recording results. Video is saved as WebM.</small>
      </footer>
    </main>
  );
}
