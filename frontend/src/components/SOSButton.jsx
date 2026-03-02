import React from 'react';
import styles from './SOSButton.module.css';

const SOSButton = ({ onClick }) => {
  return (
    <button className={styles.sosButton} onClick={onClick}>
      SOS
    </button>
  );
};

export default SOSButton;