import React from 'react';
import Orb from './Orb';
import BlurText from './BlurText';
import MissionPage from './MissionPage';
import HowItWorksPage from './HowItWorksPage';
import TechPage from './TechPage';
import '../App.css'; // Uses styles from App.css

const LandingPage = ({ missionRef }) => {
  return (
    <>
      {/* --- Landing Section --- */}
      <section className="fullscreen-section">
        <div className="orb-background">
          <Orb hoverIntensity={0.5} rotateOnHover={true} hue={0} />
        </div>
        <div className="content-overlay">
          <main className="main-content">
            <BlurText
              text="Real-Time Threat Analysis"
              delay={150}
              animateBy="words"
              direction="top"
              className="main-title-animated"
            />
            <p>Coordinating a safer tomorrow.</p>
          </main>
        </div>
      </section>

      {/* --- Mission Section --- */}
      <section ref={missionRef} className="page-section-wrapper">
        <MissionPage />
      </section>

      {/* --- How It Works Section --- */}
      <section className="page-section-wrapper alt-bg">
        <HowItWorksPage />
      </section>

      {/* --- Technology Section --- */}
      <section className="page-section-wrapper">
        <TechPage />
      </section>
    </>
  );
};

export default LandingPage;