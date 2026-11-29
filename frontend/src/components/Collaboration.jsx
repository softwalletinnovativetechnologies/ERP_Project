import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { MessageSquare, Send, Users, Megaphone, Briefcase, ClipboardList, CheckCheck, Check, Search, Bell } from 'lucide-react';

export default function Collaboration() {
  const { user, token } = useAuth();
  const socket = useSocket();

  const [activeTab, setActiveTab] = useState('messaging'); // 'messaging' | 'announcements'
  const [conversations, setConversations] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [announcements, setAnnouncements] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const messagesEndRef = useRef(null);

  // Fetch conversations
  const fetchConversations = async () => {
    try {
      const res = await axios.get('http://localhost:5000/api/collaboration/conversations', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setConversations(res.data);
    } catch (err) {
      console.error('Failed to fetch conversations:', err);
    }
  };

  // Fetch announcements
  const fetchAnnouncements = async () => {
    try {
      const res = await axios.get('http://localhost:5000/api/announcements', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setAnnouncements(res.data);
    } catch (err) {
      console.error('Failed to fetch announcements:', err);
    }
  };

  useEffect(() => {
    fetchConversations();
    fetchAnnouncements();
  }, [token]);

  // Fetch messages when selected user changes
  useEffect(() => {
    if (!selectedUser) return;

    const fetchMessages = async () => {
      setLoading(true);
      try {
        const res = await axios.get(`http://localhost:5000/api/collaboration/messages/${selectedUser._id}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setMessages(res.data);
        
        // Mark as read via API
        await axios.put(`http://localhost:5000/api/collaboration/messages/${selectedUser._id}/read`, {}, {
          headers: { Authorization: `Bearer ${token}` }
        });

        // Notify socket
        if (socket) {
          socket.emit('message:read', { senderId: selectedUser._id });
        }

        fetchConversations();
      } catch (err) {
        console.error('Failed to fetch messages:', err);
        setError('Failed to load messages');
      } finally {
        setLoading(false);
      }
    };

    fetchMessages();

    if (socket) {
      socket.emit('conversation:join', { recipientId: selectedUser._id });
    }

    return () => {
      if (socket && selectedUser) {
        socket.emit('conversation:leave', { recipientId: selectedUser._id });
      }
    };
  }, [selectedUser, socket, token]);

  // Scroll to bottom of chat
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Socket listeners
  useEffect(() => {
    if (!socket) return;

    const handleNewMessage = (msg) => {
      if (selectedUser && (msg.sender._id === selectedUser._id || msg.recipient._id === selectedUser._id)) {
        setMessages((prev) => {
          if (prev.some(m => m._id === msg._id)) return prev;
          return [...prev, msg];
        });
        if (msg.sender._id === selectedUser._id) {
          socket.emit('message:read', { senderId: selectedUser._id });
        }
      }
      fetchConversations();
    };

    const handleMessageRead = ({ readerId, senderId }) => {
      if (selectedUser && selectedUser._id === readerId) {
        setMessages((prev) => prev.map(m => ({ ...m, isRead: true })));
      }
    };

    const handleNewAnnouncement = (ann) => {
      setAnnouncements((prev) => [ann, ...prev]);
    };

    socket.on('message:new', handleNewMessage);
    socket.on('message:read', handleMessageRead);
    socket.on('announcement:new', handleNewAnnouncement);

    return () => {
      socket.off('message:new', handleNewMessage);
      socket.off('message:read', handleMessageRead);
      socket.off('announcement:new', handleNewAnnouncement);
    };
  }, [socket, selectedUser]);

  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !selectedUser || !socket) return;

    const contentToSend = newMessage.trim();
    setNewMessage('');

    socket.emit('message:send', {
      recipientId: selectedUser._id,
      content: contentToSend
    }, (response) => {
      if (response && response.success) {
        setMessages((prev) => {
          if (prev.some(m => m._id === response.message._id)) return prev;
          return [...prev, response.message];
        });
        fetchConversations();
      } else if (response && response.error) {
        alert(response.error);
      }
    });
  };

  const filteredConversations = conversations.filter(c => {
    if (!c || !c.user) return false;
    const name = typeof c.user.name === 'string' ? c.user.name : '';
    const email = typeof c.user.email === 'string' ? c.user.email : '';
    const role = typeof c.user.role === 'string' ? c.user.role : '';
    const query = typeof searchQuery === 'string' ? searchQuery : '';
    return (
      name.toLowerCase().includes(query.toLowerCase()) ||
      email.toLowerCase().includes(query.toLowerCase()) ||
      role.toLowerCase().includes(query.toLowerCase())
    );
  });

  return (
    <div className="flex h-[calc(100vh-6rem)] bg-slate-900 text-slate-100 rounded-xl overflow-hidden shadow-2xl border border-slate-800">
      {/* Sidebar Navigation */}
      <div className="w-80 bg-slate-950 border-r border-slate-800 flex flex-col">
        <div className="p-4 border-b border-slate-800 flex items-center justify-between">
          <h2 className="text-lg font-bold flex items-center gap-2 text-indigo-400">
            <MessageSquare className="w-5 h-5" /> Collaboration
          </h2>
          <div className="flex gap-1 bg-slate-900 p-1 rounded-lg">
            <button
              onClick={() => setActiveTab('messaging')}
              className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors ${activeTab === 'messaging' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'}`}
            >
              Chats
            </button>
            <button
              onClick={() => setActiveTab('announcements')}
              className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors ${activeTab === 'announcements' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'}`}
            >
              Announcements
            </button>
          </div>
        </div>

        {activeTab === 'messaging' && (
          <div className="flex-1 flex flex-col overflow-hidden">
            <div className="p-3 border-b border-slate-800">
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search colleagues..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-slate-900 text-sm text-slate-100 pl-9 pr-4 py-2 rounded-lg border border-slate-800 focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-slate-800/50">
              {filteredConversations.length === 0 ? (
                <div className="p-4 text-center text-slate-500 text-sm">No colleagues found</div>
              ) : (
                filteredConversations.map((conv) => (
                  <div
                    key={conv.user._id}
                    onClick={() => setSelectedUser(conv.user)}
                    className={`p-3 flex items-center gap-3 cursor-pointer transition-colors ${selectedUser?._id === conv.user._id ? 'bg-indigo-950/40 border-l-4 border-indigo-500' : 'hover:bg-slate-900/60'}`}
                  >
                    <div className="w-10 h-10 rounded-full bg-indigo-600/30 text-indigo-400 flex items-center justify-center font-bold text-sm">
                      {conv.user.name && typeof conv.user.name === 'string' && conv.user.name.trim().length > 0
                        ? conv.user.name.charAt(0).toUpperCase()
                        : (conv.user.email && typeof conv.user.email === 'string' && conv.user.email.trim().length > 0
                            ? conv.user.email.charAt(0).toUpperCase()
                            : 'U')}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-baseline">
                        <h4 className="text-sm font-semibold text-slate-200 truncate">
                          {conv.user.name && typeof conv.user.name === 'string' && conv.user.name.trim().length > 0
                            ? conv.user.name
                            : (conv.user.email || 'Unknown User')}
                        </h4>
                        {conv.lastMessageTime && (
                          <span className="text-[10px] text-slate-500">
                            {new Date(conv.lastMessageTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-400 truncate">
                        {conv.lastMessage || (conv.user.role && typeof conv.user.role === 'string' ? conv.user.role : 'Member')}
                      </p>
                    </div>
                    {conv.unreadCount > 0 && (
                      <span className="bg-indigo-600 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                        {conv.unreadCount}
                      </span>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {activeTab === 'announcements' && (
          <div className="flex-1 overflow-y-auto p-3 space-y-3">
            {announcements.length === 0 ? (
              <div className="p-4 text-center text-slate-500 text-sm">No announcements available</div>
            ) : (
              announcements.map((ann) => (
                <div key={ann._id} className="bg-slate-900 p-3 rounded-lg border border-slate-800 space-y-1">
                  <div className="flex justify-between items-start">
                    <h4 className="text-sm font-bold text-indigo-400">{ann.title}</h4>
                    <span className="text-[10px] bg-slate-800 px-1.5 py-0.5 rounded text-slate-400">
                      {new Date(ann.startDate).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">{ann.description}</p>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* Main Chat / Content Area */}
      <div className="flex-1 flex flex-col bg-slate-900">
        {activeTab === 'messaging' ? (
          selectedUser ? (
            <>
              {/* Chat Header */}
              <div className="p-4 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-indigo-600/30 text-indigo-400 flex items-center justify-center font-bold">
                    {selectedUser.name && typeof selectedUser.name === 'string' && selectedUser.name.trim().length > 0
                      ? selectedUser.name.charAt(0).toUpperCase()
                      : (selectedUser.email && typeof selectedUser.email === 'string' && selectedUser.email.trim().length > 0
                          ? selectedUser.email.charAt(0).toUpperCase()
                          : 'U')}
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-100">
                      {selectedUser.name && typeof selectedUser.name === 'string' && selectedUser.name.trim().length > 0
                        ? selectedUser.name
                        : (selectedUser.email || 'Unknown User')}
                    </h3>
                    <p className="text-xs text-slate-400">
                      {(selectedUser.role && typeof selectedUser.role === 'string' ? selectedUser.role : 'Member')} • {(selectedUser.email || 'No Email')}
                    </p>
                  </div>
                </div>
              </div>

              {/* Messages Area */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {loading ? (
                  <div className="flex justify-center items-center h-full text-slate-500">Loading messages...</div>
                ) : messages.length === 0 ? (
                  <div className="flex flex-col justify-center items-center h-full text-slate-500 space-y-2">
                    <MessageSquare className="w-12 h-12 stroke-1" />
                    <p>No messages yet with {selectedUser.name && typeof selectedUser.name === 'string' && selectedUser.name.trim().length > 0 ? selectedUser.name : (selectedUser.email || 'this user')}. Send a message to start the conversation!</p>
                  </div>
                ) : (
                  messages.map((msg) => {
                    const isMe = msg.sender._id === user._id || msg.sender === user._id;
                    return (
                      <div key={msg._id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                        <div className={`max-w-md rounded-2xl px-4 py-2.5 text-sm space-y-1 ${isMe ? 'bg-indigo-600 text-white rounded-br-none' : 'bg-slate-800 text-slate-100 rounded-bl-none'}`}>
                          <p className="leading-relaxed">{msg.content}</p>
                          <div className={`flex items-center gap-1.5 text-[10px] ${isMe ? 'text-indigo-200 justify-end' : 'text-slate-400 justify-start'}`}>
                            <span>{new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                            {isMe && (
                              msg.isRead ? <CheckCheck className="w-3.5 h-3.5 text-indigo-200" /> : <Check className="w-3.5 h-3.5 text-indigo-300/70" />
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Message Input */}
              <form onSubmit={handleSendMessage} className="p-3 bg-slate-950 border-t border-slate-800 flex gap-2">
                <input
                  type="text"
                  placeholder={`Type a message to ${selectedUser.name && typeof selectedUser.name === 'string' && selectedUser.name.trim().length > 0 ? selectedUser.name : (selectedUser.email || 'colleague')}...`}
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  className="flex-1 bg-slate-900 text-slate-100 px-4 py-2.5 rounded-lg border border-slate-800 text-sm focus:outline-none focus:border-indigo-500"
                />
                <button
                  type="submit"
                  disabled={!newMessage.trim()}
                  className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white px-5 py-2.5 rounded-lg flex items-center justify-center transition-colors"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </>
          ) : (
            <div className="flex flex-col justify-center items-center h-full text-slate-500 space-y-2">
              <Users className="w-16 h-16 stroke-1 text-slate-600" />
              <h3 className="text-lg font-semibold text-slate-300">Select a conversation</h3>
              <p className="text-sm text-slate-500">Choose a colleague from the sidebar to start messaging in real time.</p>
            </div>
          )
        ) : (
          <div className="flex-1 p-6 overflow-y-auto space-y-4">
            <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2">
              <Megaphone className="w-6 h-6 text-indigo-400" /> Company Announcements
            </h2>
            <div className="grid gap-4">
              {announcements.map((ann) => (
                <div key={ann._id} className="bg-slate-950 p-5 rounded-xl border border-slate-800 space-y-2">
                  <div className="flex justify-between items-start">
                    <h3 className="text-lg font-bold text-indigo-400">{ann.title}</h3>
                    <span className="text-xs bg-indigo-950 text-indigo-300 px-2.5 py-1 rounded-full border border-indigo-800/50">
                      Valid until {new Date(ann.expiryDate).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="text-sm text-slate-300 leading-relaxed">{ann.description}</p>
                  <div className="text-xs text-slate-500 pt-2 border-t border-slate-800/60">
                    Posted on {new Date(ann.createdAt).toLocaleString()}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
