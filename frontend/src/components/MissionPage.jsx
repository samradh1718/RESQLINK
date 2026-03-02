import React from 'react';
import { motion } from 'framer-motion';
import styles from './ContentPage.module.css'; // Using a shared style file

const MissionPage = () => {
  // ... (variants code is the same)
  const containerVariants = { hidden: { opacity: 0 }, visible: { opacity: 1, transition: { staggerChildren: 0.3 } } };
  const itemVariants = { hidden: { opacity: 0, y: 50 }, visible: { opacity: 1, y: 0, transition: { duration: 0.8, ease: "easeOut" } } };

  return (
    <motion.div 
      className={styles.contentContainer}
      variants={containerVariants}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.3 }}
    >
      <motion.h2 variants={itemVariants} className={styles.title}>
        Our Mission
      </motion.h2>
      <motion.div variants={itemVariants} className={styles.separator}></motion.div>
      <motion.p variants={itemVariants} className={styles.paragraph}>
        In an age of unpredictable natural events, rapid and coordinated response is paramount. ResQLink was founded on a simple principle: to leverage technology to bridge the gap between a disaster event and the arrival of effective aid.
      </motion.p>
      <motion.p variants={itemVariants} className={styles.paragraph}>
        Our platform synthesizes data from global environmental satellites, seismic sensors, and on-the-ground citizen reports to create a unified, live operational picture. By identifying vulnerable areas and estimating affected populations in the critical first hours, we empower rescue teams to allocate resources with unprecedented speed and precision.
      </motion.p>
    </motion.div>
  );
};

export default MissionPage;