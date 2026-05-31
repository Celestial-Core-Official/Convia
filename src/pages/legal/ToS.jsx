import React from 'react';

/* CheapKeyz — Terms of Service */
function ToS({ go }) {
  return (
    <div className="fade-in">
      <section style={{ paddingTop: 70, paddingBottom: 90 }}>
        <div className="container" style={{ maxWidth: 720 }}>
          <div className="fade-up">
            <div className="eyebrow" style={{ marginBottom: 10 }}>Legal</div>
            <h1 className="display" style={{ fontSize: 42, marginBottom: 24 }}>Terms of Service</h1>
            <p className="muted" style={{ fontSize: 16, lineHeight: 1.6 }}>
              Hi.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}

Object.assign(window, { ToS });
