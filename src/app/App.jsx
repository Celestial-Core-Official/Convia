import React from 'react';
import ReactDOM from 'react-dom/client';
import { supabase } from "../lib/supabase";

/* CheapKeyz — app shell, routing */
function App() {
  const [route, setRoute] = React.useState("home");
  const [active, setActive] = React.useState(null);     // active product for detail
  const [isLoggedIn, setIsLoggedIn] = React.useState(false);
  const [ready, setReady] = React.useState(false);
  const scrollRef = React.useRef(null);

  React.useEffect(() => {
    let live = true;
    window.CKData.loadCheapKeyzStore().finally(() => {
      if (!live) return;
      const maintenance = window.CK?.SETTINGS?.store?.maintenance;
      const pathRoute = window.location.pathname.replace(/^\/+/, "").toLowerCase();
      const known = ["home", "shop", "account", "status", "tos", "privacy", "maintenance", "notfound"];
      setRoute((r) => {
        const next = known.includes(pathRoute) ? pathRoute : r;
        return maintenance && next !== "dashboard" && next !== "login" ? "maintenance" : next;
      });
      setReady(true);
    });
    return () => { live = false; };
  }, []);

  // Check if user is logged in on mount
  React.useEffect(() => {
    supabase?.auth.getSession().then(({ data }) => setIsLoggedIn(Boolean(data.session)));
  }, []);

  // Secret /dashboard access — only reachable by typing #dashboard (or #/dashboard) in the URL.
  // Not linked anywhere in the public UI.
  React.useEffect(() => {
    const checkHash = () => {
      const h = (window.location.hash || "").replace(/^#\/?/, "").toLowerCase();
      if (h === "dashboard") {
        if (!supabase) { setRoute("login"); return; }
        supabase?.auth.getSession().then(({ data }) => setRoute(data.session ? "dashboard" : "login"));
        scrollRef.current && (scrollRef.current.scrollTop = 0);
      }
    };
    checkHash();
    window.addEventListener("hashchange", checkHash);
    return () => window.removeEventListener("hashchange", checkHash);
  }, []);

  const online = 1247;

  const go = (r) => { 
    // Leaving the dashboard? clear the #dashboard hash so the button works again next time.
    if (r !== "dashboard" && window.location.hash) {
      history.replaceState(null, "", window.location.pathname + window.location.search);
    }
    // Protect dashboard route
    if (r === "dashboard" && !isLoggedIn) {
      // Show login prompt instead
      setRoute("login");
      scrollRef.current && (scrollRef.current.scrollTop = 0);
      return;
    }
    setRoute(r); 
    scrollRef.current && (scrollRef.current.scrollTop = 0); 
  };

  // Direct dashboard open (used by the nav button). Works regardless of current hash.
  const openDashboard = () => {
    if (!supabase) { setRoute("login"); return; }
    supabase?.auth.getSession().then(({ data }) => {
      setRoute(data.session ? "dashboard" : "login");
      scrollRef.current && (scrollRef.current.scrollTop = 0);
    });
  };

  const openProduct = (p) => { setActive(p); setRoute("product"); scrollRef.current && (scrollRef.current.scrollTop = 0); };

  // Placeholder for add-to-cart — currently disabled as cart functionality moved to backend
  const addToCart = (p, key) => {
    console.log("Add to cart disabled — will integrate with backend later", p, key);
  };

  const loginWithDiscord = async () => {
    if (!supabase) {
      alert("Supabase is not configured.");
      return;
    }
    await supabase.auth.signInWithOAuth({
      provider: "discord",
      options: { redirectTo: `${window.location.origin}/#dashboard` },
    });
  };

  const logout = async () => {
    await supabase?.auth.signOut();
    setIsLoggedIn(false);
    setRoute("home");
  };

  return (
    <div id="scrollroot" ref={scrollRef} style={{ height: "100vh", overflowY: "auto", overflowX: "hidden", position: "relative",
      background: "linear-gradient(180deg, var(--bg-grad-top), var(--bg) 420px)" }}>
      {!ready && <section style={{ minHeight: "100vh", display: "grid", placeItems: "center" }}><span className="mono faint">Loading CheapKeyz...</span></section>}
      {ready && <>
      {(isLoggedIn && route === "dashboard") || route === "maintenance" || route === "notfound" ? null : <Nav route={route} go={go} online={online} />}

      {route === "home" && <Home go={go} openProduct={openProduct} addToCart={addToCart} />}
      {route === "shop" && <Shop go={go} openProduct={openProduct} addToCart={addToCart} />}
      {route === "product" && active && <ProductDetail product={active} go={go} openProduct={openProduct} addToCart={addToCart} />}
      {route === "account" && <Account go={go} openProduct={openProduct} />}
      {route === "dashboard" && isLoggedIn && <AdminDashboard go={go} openProduct={openProduct} logout={logout} />}
      {route === "login" && <LoginPrompt loginWithDiscord={loginWithDiscord} go={go} />}
      {route === "status" && <Status go={go} />}
      {route === "tos" && <ToS go={go} />}
      {route === "privacy" && <PrivacyPolicy go={go} />}
      {route === "maintenance" && <Maintenance go={go} />}
      {route === "notfound" && <NotFound go={go} />}

      {(isLoggedIn && route === "dashboard") || route === "maintenance" || route === "notfound" ? null : <Footer go={go} openDashboard={openDashboard} />}
      </>}
    </div>
  );
}

/* Login Prompt Component */
function LoginPrompt({ loginWithDiscord, go }) {
  return (
    <section style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: "40px 20px" }}>
      <style>{`
        .login-container {
          background: var(--surface);
          border: 1px solid var(--border-soft);
          border-radius: var(--r-lg);
          padding: 48px 32px;
          text-align: center;
          max-width: 420px;
        }

        .login-title {
          font-size: 28px;
          font-weight: 700;
          margin-bottom: 12px;
        }

        .login-subtitle {
          color: var(--text-2);
          margin-bottom: 32px;
          font-size: 14px;
          line-height: 1.6;
        }

        .discord-login-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
          padding: 14px 28px;
          background: #5865F2;
          color: white;
          border: none;
          border-radius: var(--r-sm);
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s var(--ease);
          font-size: 14px;
          width: 100%;
          margin-bottom: 16px;
        }

        .discord-login-btn:hover {
          background: #4752C4;
          transform: translateY(-2px);
          box-shadow: 0 8px 20px -8px #5865F2;
        }

        .back-btn {
          padding: 12px 20px;
          background: var(--surface-2);
          border: 1px solid var(--border);
          border-radius: var(--r-sm);
          color: var(--text-2);
          cursor: pointer;
          font-weight: 500;
          transition: all 0.2s var(--ease);
          width: 100%;
        }

        .back-btn:hover {
          background: var(--surface-3);
          border-color: var(--border-strong);
          color: var(--text);
        }
      `}</style>

      <div className="login-container">
        <div className="login-title">Admin Access</div>
        <div className="login-subtitle">
          Log in with Discord to access the admin dashboard and customize your site. Only authorized Discord accounts can log in.
        </div>
        <button className="discord-login-btn" onClick={loginWithDiscord}>
          <svg width="20" height="20" viewBox="0 0 127.14 96.36" fill="currentColor">
            <path d="M107.7,8.07A105.15,105.15,0,0,0,81.47,0a72.06,72.06,0,0,0-3.36,6.83A97.68,97.68,0,0,0,49,6.83,72.37,72.37,0,0,0,45.64,0A105.89,105.89,0,0,0,19.39,8.09C2.79,32.65-1.71,56.6.54,80.21h0A105.73,105.73,0,0,0,32.71,96.36,77.7,77.7,0,0,0,39.6,85.25a68.42,68.42,0,0,1-10.85-5.18c.91-.66,1.8-1.34,2.66-2a77.15,77.15,0,0,0,64.32,0c.87.71,1.76,1.39,2.66,2a68.68,68.68,0,0,1-10.87,5.22,77,77,0,0,0,6.89,11.1A105.25,105.25,0,0,0,126.6,80.22h0C129.24,52.84,122.09,29.11,107.7,8.07ZM42.45,65.69C36.18,65.69,31,60.55,31,53.88s5-11.8,11.47-11.8S54,47.16,53.89,53.88,48.84,65.69,42.45,65.69Zm42.24,0C78.41,65.69,73.25,60.55,73.25,53.88s5-11.8,11.44-11.8S96.23,47.16,96.12,53.88,91.08,65.69,84.69,65.69Z"/>
          </svg>
          Log in with Discord
        </button>
        <button className="back-btn" onClick={() => go("home")}>← Back to Home</button>
      </div>
    </section>
  );
}

ReactDOM.createRoot(document.getElementById("root")).render(<App />);
