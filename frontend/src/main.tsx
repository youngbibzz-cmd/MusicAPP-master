import { StrictMode } from "react"; // helps catch mistakes in development
import { createRoot } from "react-dom/client"; // starts React in the browser
import { BrowserRouter } from "react-router-dom"; // enables page navigation
import App from "./App"; // the main app component
import { AuthProvider } from "./AuthContext"; // shares login state
import { PlayerProvider } from "./PlayerContext"; // shares audio player state
import "./index.css"; // load all styles

createRoot(document.getElementById("root")!).render( // draw the app inside <div id="root">
  <StrictMode>
    {/* development-only safety checks */}
    <BrowserRouter>
      {/* makes routes work */}
      <AuthProvider>
        {/* everyone below can read who is logged in */}
        <PlayerProvider>
          {/* everyone below can control the music player */}
          <App />
        </PlayerProvider>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>
);