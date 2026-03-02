import React, { useState, useEffect, useContext, useRef } from 'react';
import { db } from '../services/firebase';
import { collection, query, orderBy, onSnapshot, addDoc, serverTimestamp } from 'firebase/firestore';
import { AuthContext } from '../context/AuthContext';
import styles from './ChatBox.module.css';

const ChatBox = ({ reportId, isReadOnly = false }) => {
    const { user } = useContext(AuthContext);
    const [messages, setMessages] = useState([]);
    const [newMessage, setNewMessage] = useState('');
    const messagesEndRef = useRef(null);

    useEffect(() => {
        if (!reportId) return;

        const messagesRef = collection(db, 'reports', reportId, 'messages');
        const q = query(messagesRef, orderBy('createdAt', 'asc'));

        const unsubscribe = onSnapshot(q, (snapshot) => {
            const msgs = [];
            snapshot.forEach((doc) => {
                msgs.push({ id: doc.id, ...doc.data() });
            });
            setMessages(msgs);
        });

        return () => unsubscribe();
    }, [reportId]);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    const handleSendMessage = async (e) => {
        e.preventDefault();
        if (!newMessage.trim() || isReadOnly) return;

        try {
            const messagesRef = collection(db, 'reports', reportId, 'messages');
            await addDoc(messagesRef, {
                text: newMessage,
                senderId: user.uid,
                senderName: user.name,
                role: user.role,
                createdAt: serverTimestamp()
            });
            setNewMessage('');
        } catch (error) {
            console.error('Error sending message:', error);
        }
    };

    return (
        <div className={styles.chatContainer}>
            <div className={styles.messagesList} style={isReadOnly ? { paddingBottom: '10px' } : {}}>
                {messages.length === 0 ? (
                    <p className={styles.noMessages}>
                        {isReadOnly ? "No messages were sent during this mission." : "No messages yet. Start the conversation!"}
                    </p>
                ) : (
                    messages.map((msg) => {
                        const isMe = msg.senderId === user?.uid;
                        return (
                            <div key={msg.id} className={`${styles.messageWrapper} ${isMe ? styles.myMessage : styles.theirMessage}`}>
                                <span className={styles.senderName}>{msg.senderName} ({msg.role})</span>
                                <div className={styles.messageBubble}>
                                    {msg.text}
                                </div>
                            </div>
                        )
                    })
                )}
                <div ref={messagesEndRef} />
            </div>

            {!isReadOnly && (
                <form onSubmit={handleSendMessage} className={styles.inputArea}>
                    <input
                        type="text"
                        value={newMessage}
                        onChange={(e) => setNewMessage(e.target.value)}
                        placeholder="Type a message..."
                        className={styles.messageInput}
                    />
                    <button type="submit" className={styles.sendButton} disabled={!newMessage.trim()}>Send</button>
                </form>
            )}
        </div>
    );
};

export default ChatBox;
