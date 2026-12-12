import { useState, useEffect } from "react";
import { m as motion, AnimatePresence } from "framer-motion";

import { startAnalyticsIfAllowed, stopAnalytics } from "@/lib/analytics";

const STORAGE_KEY = "taxi-bb-cookie-consent-v2";

export function CookieBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) {
      setVisible(true);
    }
    return undefined;
  }, []);

  const accept = () => {
    localStorage.setItem(STORAGE_KEY, "accepted");
    setVisible(false);
    // Consent only takes effect from here on, so the current page has to be
    // registered explicitly: the pageview for this visit was skipped while
    // the decision was still open.
    startAnalyticsIfAllowed(window.location.pathname || "/");
  };

  const decline = () => {
    localStorage.setItem(STORAGE_KEY, "declined");
    setVisible(false);
    stopAnalytics();
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={false}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 80 }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          className="taxi-consent"
          role="region"
          aria-label="Cookies und Datenschutz"
        >
          <p>Wir nutzen notwendige Speicherfunktionen. Mit Ihrer Zustimmung messen wir Seitenaufrufe und die Herkunft von Anfragen.</p>
          <details>
            <summary>Datenschutz und Details</summary>
            <p>Eine zufällige Besuchskennung verknüpft Ihre Anfrage mit dem Bearbeitungsstatus. Die Auswertung erfolgt auf unserem Server, ohne Weitergabe an Dritte, Werbeprofile oder Wiedererkennung bei späteren Besuchen. <a href="/datenschutz/">Datenschutzerklärung</a></p>
          </details>
          <div>
            <button type="button" onClick={decline}>Ablehnen</button>
            <button type="button" onClick={accept}>Akzeptieren</button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
