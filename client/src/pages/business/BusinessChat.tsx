import { useState, useEffect, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import { useQuery } from '@tanstack/react-query';
import { useLocation } from 'wouter';
import BusinessLayout from '../../components/business/BusinessLayout';

const SOCKET_URL = 'http://localhost:3001';

interface Message {
  id: string;
  chatId: string;
  senderType: 'user' | 'admin';
  senderId: string;
  senderName: string;
  messageType: 'text' | 'image' | 'file' | 'banner';
  content: string;
  attachmentUrl?: string;
  bannerColor?: string;
  isRead: boolean;
  createdAt: string;
}

interface SupportChat {
  id: string;
  userId: string;
  status: 'open' | 'closed' | 'escalated';
  priority: 'low' | 'normal' | 'high' | 'urgent';
  subject?: string;
  category?: string;
  userEmail: string;
  userName: string;
  unreadCount: number;
  lastMessageAt: string;
  createdAt: string;
}

export default function BusinessChat() {
  const [, setLocation] = useLocation();
  const [messages, setMessages] = useState<Message[]>([]);
  const [messageText, setMessageText] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [currentChat, setCurrentChat] = useState<SupportChat | null>(null);
  
  const socketRef = useRef<Socket | null>(null);
  const typingTimeoutRef = useRef<any>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Fetch or create chat
  const { data: chatData, refetch: refetchChat, isLoading: isLoadingChat } = useQuery({
    queryKey: ['businessChat'],
    queryFn: async () => {
      console.log('🔍 Fetching business chat...');
      const res = await fetch('/api/business/support/chat', { 
        credentials: 'include' 
      });
      console.log('📡 Chat response status:', res.status);
      
      if (res.status === 401 || res.status === 403) {
        setLocation('/auth');
        throw new Error('Unauthorized');
      }
      if (!res.ok) {
        const errorData = await res.json();
        console.error('❌ Chat error:', errorData);
        throw new Error('Failed to fetch chat');
      }
      
      const data = await res.json();
      console.log('✅ Chat loaded:', data.chat);
      return data;
    },
    refetchOnWindowFocus: false,
  });

  // Fetch messages when chat is loaded
  useEffect(() => {
    if (chatData?.chat) {
      console.log('💬 Chat data loaded, setting current chat:', chatData.chat);
      setCurrentChat(chatData.chat);
      loadMessages(chatData.chat.id);
      
      // Join the chat room via WebSocket if connected
      if (socketRef.current?.connected) {
        console.log('🚪 Joining chat room via WebSocket:', chatData.chat.id);
        socketRef.current.emit('join-chat', { 
          chatId: chatData.chat.id, 
          userType: 'user' 
        });
      }
    }
  }, [chatData]);

  const loadMessages = async (chatId: string) => {
    try {
      const res = await fetch(`/api/business/support/messages/${chatId}`, {
        credentials: 'include'
      });
      if (res.ok) {
        const data = await res.json();
        setMessages(data.messages || []);
        scrollToBottom();
        
        // Mark messages as read
        markMessagesAsRead(chatId);
      }
    } catch (error) {
      console.error('Error loading messages:', error);
    }
  };

  const markMessagesAsRead = async (chatId: string) => {
    try {
      await fetch(`/api/business/support/messages/${chatId}/read`, {
        method: 'POST',
        credentials: 'include'
      });
    } catch (error) {
      console.error('Error marking messages as read:', error);
    }
  };

  // WebSocket connection
  useEffect(() => {
    connectWebSocket();
    
    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
    };
  }, []);

  const connectWebSocket = () => {
    console.log('🔌 Connecting to WebSocket...');
    const socket = io(SOCKET_URL, {
      withCredentials: true,
      transports: ['websocket'],
    });

    socket.on('connect', () => {
      console.log('✅ Business WebSocket connected - ID:', socket.id);
      
      // Join the chat room if we have a chat
      if (currentChat) {
        console.log('🚪 Joining chat room:', currentChat.id);
        socket.emit('join-chat', { chatId: currentChat.id, userType: 'user' });
      }
    });

    socket.on('new-message', (message: Message) => {
      console.log('📩 New message received via WebSocket:', message);
      setMessages(prev => {
        // Avoid duplicates
        if (prev.some(m => m.id === message.id)) {
          console.log('⚠️ Duplicate message, skipping');
          return prev;
        }
        console.log('➕ Adding message to state');
        return [...prev, message];
      });
      scrollToBottom();
      
      // Mark as read if admin message
      if (message.senderType === 'admin' && currentChat) {
        console.log('👁️ Marking admin message as read');
        markMessagesAsRead(currentChat.id);
      }
    });

    socket.on('admin-typing', (data: any) => {
      console.log('⌨️ Admin is typing:', data);
      if (currentChat && data.chatId === currentChat.id) {
        setIsTyping(true);
        setTimeout(() => setIsTyping(false), 3000);
      }
    });

    socket.on('admin-stopped-typing', () => {
      console.log('🛑 Admin stopped typing');
      setIsTyping(false);
    });

    socket.on('disconnect', () => {
      console.log('❌ WebSocket disconnected');
    });

    socket.on('error', (error: any) => {
      console.error('🔥 WebSocket error:', error);
    });

    socketRef.current = socket;
  };

  const scrollToBottom = () => {
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!messageText.trim() || !currentChat || isSending) return;
    
    setIsSending(true);
    
    try {
      console.log('📤 Sending message:', { chatId: currentChat.id, content: messageText });
      
      const res = await fetch('/api/business/support/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          chatId: currentChat.id,
          content: messageText,
          messageType: 'text'
        })
      });
      
      console.log('📥 Response status:', res.status);
      
      if (!res.ok) {
        const errorData = await res.json();
        console.error('❌ Error response:', errorData);
        throw new Error(errorData.error || 'Failed to send message');
      }
      
      const data = await res.json();
      console.log('✅ Message sent:', data.message);
      
      setMessages(prev => [...prev, data.message]);
      setMessageText('');
      scrollToBottom();
      
      // Emit socket events
      if (socketRef.current) {
        console.log('📡 Emitting new-message event via WebSocket');
        socketRef.current.emit('new-message', data.message);
        socketRef.current.emit('user-stopped-typing', { chatId: currentChat.id });
      }
    } catch (error) {
      console.error('❌ Error sending message:', error);
      alert('Error al enviar mensaje: ' + (error instanceof Error ? error.message : 'Unknown error'));
    } finally {
      setIsSending(false);
    }
  };

  const handleTyping = () => {
    if (!currentChat) return;
    
    if (socketRef.current) {
      socketRef.current.emit('user-typing', { 
        chatId: currentChat.id,
        userType: 'user' 
      });
    }
    
    // Clear existing timeout
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
    
    // Set new timeout
    typingTimeoutRef.current = setTimeout(() => {
      if (socketRef.current) {
        socketRef.current.emit('user-stopped-typing', { 
          chatId: currentChat.id,
          userType: 'user' 
        });
      }
    }, 1000);
  };

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString('es-DO', { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    
    if (date.toDateString() === today.toDateString()) {
      return 'Hoy';
    } else if (date.toDateString() === yesterday.toDateString()) {
      return 'Ayer';
    } else {
      return date.toLocaleDateString('es-DO', { 
        day: 'numeric', 
        month: 'short' 
      });
    }
  };

  return (
    <BusinessLayout activeSection="support">
      <style>{`
        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: translateY(10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .chat-wrapper {
          width: 100%;
          max-width: 100%;
          height: calc(100vh - 120px);
          display: flex;
          flex-direction: column;
          animation: fadeIn 0.4s ease;
        }

        .chat-header {
          display: flex;
          align-items: center;
          gap: 16px;
          padding: 24px 32px;
          background: #ffffff;
          border-bottom: 1px solid #e2e8f0;
          border-radius: 16px 16px 0 0;
        }

        .chat-header-icon {
          width: 48px;
          height: 48px;
          border-radius: 12px;
          background: rgba(14, 17, 22, 0.04);
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .chat-header-icon svg {
          width: 24px;
          height: 24px;
          stroke: #0e1116;
        }

        .chat-header-info h2 {
          font-size: 18px;
          font-weight: 600;
          color: #0e1116;
          margin: 0 0 4px 0;
        }

        .chat-header-info p {
          font-size: 13px;
          color: #64748b;
          margin: 0;
        }

        .chat-status {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 4px 10px;
          border-radius: 999px;
          font-size: 11px;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          margin-left: auto;
        }

        .chat-status.open {
          background: #d1fae5;
          color: #065f46;
        }

        .chat-status.closed {
          background: #f1f5f9;
          color: #64748b;
        }

        .chat-messages {
          flex: 1;
          overflow-y: auto;
          padding: 32px;
          background: #f8f9fa;
          display: flex;
          flex-direction: column;
          gap: 16px;
        }

        .message-group {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .message {
          display: flex;
          gap: 12px;
          animation: fadeIn 0.3s ease;
        }

        .message.user {
          flex-direction: row-reverse;
        }

        .message-avatar {
          width: 36px;
          height: 36px;
          border-radius: 10px;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          font-weight: 600;
          font-size: 14px;
          flex-shrink: 0;
        }

        .message-avatar.admin {
          background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
        }

        .message-content {
          max-width: 60%;
          display: flex;
          flex-direction: column;
          gap: 4px;
        }

        .message.user .message-content {
          align-items: flex-end;
        }

        .message-bubble {
          padding: 12px 16px;
          border-radius: 16px;
          font-size: 14px;
          line-height: 1.5;
          word-wrap: break-word;
        }

        .message.user .message-bubble {
          background: #0e1116;
          color: #ffffff;
          border-bottom-right-radius: 4px;
        }

        .message.admin .message-bubble {
          background: #ffffff;
          color: #0e1116;
          border: 1px solid #e2e8f0;
          border-bottom-left-radius: 4px;
        }

        .message-banner {
          padding: 16px 20px;
          border-radius: 12px;
          display: flex;
          align-items: flex-start;
          gap: 12px;
          max-width: 80%;
          margin: 8px 0;
        }

        .message-banner.blue {
          background: #dbeafe;
          color: #1e40af;
        }

        .message-banner.green {
          background: #d1fae5;
          color: #065f46;
        }

        .message-banner.yellow {
          background: #fef3c7;
          color: #92400e;
        }

        .message-banner.red {
          background: #fee2e2;
          color: #991b1b;
        }

        .message-banner svg {
          width: 20px;
          height: 20px;
          flex-shrink: 0;
          margin-top: 2px;
        }

        .message-banner-content {
          flex: 1;
        }

        .message-banner-title {
          font-weight: 600;
          font-size: 14px;
          margin-bottom: 4px;
        }

        .message-banner-description {
          font-size: 13px;
          line-height: 1.5;
          opacity: 0.9;
        }

        .message-time {
          font-size: 11px;
          color: #94a3b8;
          padding: 0 4px;
        }

        .typing-indicator {
          display: flex;
          gap: 12px;
          padding: 12px 0;
          animation: fadeIn 0.3s ease;
        }

        .typing-dots {
          display: flex;
          gap: 4px;
          padding: 12px 16px;
          background: #ffffff;
          border: 1px solid #e2e8f0;
          border-radius: 16px;
        }

        .typing-dot {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          background: #cbd5e1;
          animation: typing 1.4s infinite;
        }

        .typing-dot:nth-child(2) {
          animation-delay: 0.2s;
        }

        .typing-dot:nth-child(3) {
          animation-delay: 0.4s;
        }

        @keyframes typing {
          0%, 60%, 100% {
            transform: translateY(0);
            opacity: 0.5;
          }
          30% {
            transform: translateY(-8px);
            opacity: 1;
          }
        }

        .chat-input-container {
          padding: 24px 32px;
          background: #ffffff;
          border-top: 1px solid #e2e8f0;
          border-radius: 0 0 16px 16px;
        }

        .chat-input-form {
          display: flex;
          gap: 12px;
          align-items: flex-end;
        }

        .chat-input-wrapper {
          flex: 1;
          position: relative;
        }

        .chat-input {
          width: 100%;
          padding: 14px 20px;
          border: 1px solid #e2e8f0;
          border-radius: 12px;
          font-size: 14px;
          font-family: inherit;
          color: #0e1116;
          background: #f8f9fa;
          resize: none;
          min-height: 48px;
          max-height: 120px;
          transition: all 180ms ease;
        }

        .chat-input:focus {
          outline: none;
          border-color: #0e1116;
          background: #ffffff;
          box-shadow: 0 0 0 3px rgba(14, 17, 22, 0.08);
        }

        .chat-input::placeholder {
          color: #94a3b8;
        }

        .chat-send-btn {
          width: 48px;
          height: 48px;
          border-radius: 12px;
          background: #0e1116;
          border: none;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          transition: all 180ms ease;
          flex-shrink: 0;
        }

        .chat-send-btn:hover:not(:disabled) {
          background: #1a1f28;
          transform: translateY(-2px);
          box-shadow: 0 4px 12px rgba(14, 17, 22, 0.2);
        }

        .chat-send-btn:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .chat-send-btn svg {
          width: 20px;
          height: 20px;
          stroke: #ffffff;
        }

        .empty-state {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 60px 40px;
          text-align: center;
        }

        .empty-icon {
          width: 64px;
          height: 64px;
          margin-bottom: 20px;
          opacity: 0.3;
          color: #0e1116;
        }

        .empty-title {
          font-size: 18px;
          font-weight: 600;
          color: #0e1116;
          margin-bottom: 8px;
        }

        .empty-text {
          font-size: 14px;
          color: #64748b;
          max-width: 400px;
        }

        .date-divider {
          display: flex;
          align-items: center;
          gap: 16px;
          margin: 24px 0 16px;
        }

        .date-divider::before,
        .date-divider::after {
          content: '';
          flex: 1;
          height: 1px;
          background: #e2e8f0;
        }

        .date-divider-text {
          font-size: 12px;
          font-weight: 600;
          color: #94a3b8;
          text-transform: uppercase;
          letter-spacing: 0.05em;
        }

        @media (max-width: 768px) {
          .chat-wrapper {
            height: calc(100vh - 140px);
          }

          .message-content {
            max-width: 75%;
          }
        }
      `}</style>

      <div className="chat-wrapper">
        {/* Chat Header */}
        <div className="chat-header">
          <div className="chat-header-icon">
            <svg viewBox="0 0 24 24" fill="none" strokeWidth="2">
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
            </svg>
          </div>
          <div className="chat-header-info">
            <h2>Chat de Soporte</h2>
            <p>{isLoadingChat ? 'Cargando...' : 'Responde en minutos'}</p>
          </div>
          {currentChat && (
            <span className={`chat-status ${currentChat.status}`}>
              {currentChat.status === 'open' ? 'Activo' : 'Cerrado'}
            </span>
          )}
        </div>

        {/* Messages Area */}
        <div className="chat-messages">
          {messages.length === 0 ? (
            <div className="empty-state">
              <svg className="empty-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
                <path d="M9 10h6M9 14h3"/>
              </svg>
              <h3 className="empty-title">Inicia la conversación</h3>
              <p className="empty-text">
                Envía tu primer mensaje y nuestro equipo de soporte te responderá pronto
              </p>
            </div>
          ) : (
            <>
              {messages.map((message, index) => {
                const prevMessage = index > 0 ? messages[index - 1] : null;
                const showDate = !prevMessage || 
                  formatDate(message.createdAt) !== formatDate(prevMessage.createdAt);

                return (
                  <div key={message.id}>
                    {showDate && (
                      <div className="date-divider">
                        <span className="date-divider-text">
                          {formatDate(message.createdAt)}
                        </span>
                      </div>
                    )}
                    
                    {message.messageType === 'banner' ? (
                      <div className={`message-banner ${message.bannerColor || 'blue'}`}>
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <circle cx="12" cy="12" r="10"/>
                          <path d="M12 16v-4M12 8h.01"/>
                        </svg>
                        <div className="message-banner-content">
                          <div className="message-banner-title">
                            {message.content.split('|||')[0]}
                          </div>
                          <div className="message-banner-description">
                            {message.content.split('|||')[1]}
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className={`message ${message.senderType}`}>
                        <div className={`message-avatar ${message.senderType}`}>
                          {message.senderType === 'admin' ? 'A' : 'U'}
                        </div>
                        <div className="message-content">
                          <div className="message-bubble">
                            {message.content}
                          </div>
                          <span className="message-time">
                            {formatTime(message.createdAt)}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
              
              {isTyping && (
                <div className="typing-indicator">
                  <div className="message-avatar admin">A</div>
                  <div className="typing-dots">
                    <div className="typing-dot"></div>
                    <div className="typing-dot"></div>
                    <div className="typing-dot"></div>
                  </div>
                </div>
              )}
              
              <div ref={messagesEndRef} />
            </>
          )}
        </div>

        {/* Input Area */}
        <div className="chat-input-container">
          <form onSubmit={handleSendMessage} className="chat-input-form">
            <div className="chat-input-wrapper">
              <textarea
                className="chat-input"
                value={messageText}
                onChange={(e) => {
                  setMessageText(e.target.value);
                  handleTyping();
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSendMessage(e);
                  }
                }}
                placeholder="Escribe tu mensaje..."
                rows={1}
                disabled={isSending}
              />
            </div>
            <button 
              type="submit" 
              className="chat-send-btn"
              disabled={!messageText.trim() || isSending}
            >
              <svg viewBox="0 0 24 24" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="22" y1="2" x2="11" y2="13"/>
                <polygon points="22 2 15 22 11 13 2 9 22 2"/>
              </svg>
            </button>
          </form>
        </div>
      </div>
    </BusinessLayout>
  );
}
