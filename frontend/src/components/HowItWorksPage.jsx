import React from 'react';
import { motion } from 'framer-motion';
import styles from './ContentPage.module.css';

const HowItWorksPage = () => {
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
        How It Works
      </motion.h2>
      <motion.div variants={itemVariants} className={styles.separator}></motion.div>
      <motion.p variants={itemVariants} className={styles.paragraph}>
        ResQLink operates on a three-pronged approach: Detect, Analyze, and Mobilize. Our system continuously monitors global data streams for disaster indicators. When an event is detected, our algorithms analyze the impact zone, cross-referencing it with population density maps to provide instant estimates. This critical information is then relayed to our network of verified volunteers and partner agencies, enabling a targeted and efficient response.
      </motion.p>
    </motion.div>
  );
};

export default HowItWorksPage;