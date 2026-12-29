import { useEffect, useState } from "react";
import { GLOBAL_LOADER_GIF_URL, useGlobalLoader } from "../hooks/useGlobalLoader";

export default function GlobalLoader({ forceVisible = false }) {
  const { visible } = useGlobalLoader();
  const isShowing = forceVisible || visible;
  const [rendered, setRendered] = useState(isShowing);

  useEffect(() => {
    if (isShowing) {
      setRendered(true);
      return;
    }
    const timer = setTimeout(() => setRendered(false), 260);
    return () => clearTimeout(timer);
  }, [isShowing]);

  if (!rendered) return null;

  return (
    <div
      className={`global-loader-overlay ${isShowing ? "visible" : "hiding"}`}
      role="status"
      aria-live="polite"
      aria-label="Loading content"
    >
      <div className="global-loader-box">
        <img
          src={GLOBAL_LOADER_GIF_URL}
          alt="Loading animation"
          className="global-loader-gif"
        />
      </div>
    </div>
  );
}
