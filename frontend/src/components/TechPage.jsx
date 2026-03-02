import React from 'react';
import { motion } from 'framer-motion';
import styles from './ContentPage.module.css';

const TechPage = () => {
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
        Our Technology
      </motion.h2>
      <motion.div variants={itemVariants} className={styles.separator}></motion.div>
      <motion.p variants={itemVariants} className={styles.paragraph}>
        The ResQLink platform is built on a robust, cloud-native infrastructure designed for high availability and scalability. Our backend, powered by Node.js and MongoDB, processes vast amounts of geospatial data in real-time. The frontend, built with React, provides a highly interactive and responsive user experience for both public users and registered operatives, featuring live maps and real-time communication channels.
      </motion.p>
    </motion.div>
  );
};

export default TechPage;