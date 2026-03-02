import React from 'react';
import styles from './Footer.module.css';

const Footer = () => {
  return (
    <footer className={styles.footer}>
      <div className={styles.footerContent}>
        <h3>ResQLink</h3>
        <p>Connecting help with those in need, faster.</p>
        <div className={styles.socials}>
          <a href="#">Twitter</a>
          <a href="#">Facebook</a>
          <a href="#">Instagram</a>
        </div>
      </div>
      <div className={styles.footerBottom}>
        <p>&copy; {new Date().getFullYear()} ResQLink. All Rights Reserved.</p>
      </div>
    </footer>
  );
};

export default Footer;