import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { MessageSquare, Send } from 'lucide-react';

export default function DiscussionBox({ targetType, targetId }) {
  const { token } = useAuth();
  const socket = useSocket();

  const [discussions, setDiscussions] = useState([]);
  const [newContent, setNewContent] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    if (!targetType || !targetId) return;

    const fetchDiscussions = async () => {
      setLoading(true);
      try {
        const res = await axios.get(`http://localhost:5000/api/collaboration/discussions/${targetType}/${targetId}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setDiscussions(res.data);
      } catch (err) {
        console.error('Failed to fetch discussions:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchDiscussions();

    if (socket) {
      const roomKey = `${targetType.toLowerCase()}:${targetId}`;
      socket.emit(`${targetType.toLowerCase()}:join`, { [`${targetType.toLowerCase()}Id`]: targetId });

      const handleNewDiscussion = (disc) => {
        if (disc.targetType === targetType && disc.targetId === targetId) {
          setDiscussions((prev) => [...prev, disc]);
        }
      };

      socket.on('discussion:new', handleNewDiscussion);

      return () => {
        socket.emit(`${targetType.toLowerCase()}:leave`, { [`${targetType.toLowerCase()}Id`]: targetId });
        socket.off('discussion:new', handleNewDiscussion);
      };
    }
  }, [targetType, targetId, socket, token]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [discussions]);

  const handleSend = (e) => {
    e.preventDefault();
    if (!newContent.trim() || !socket) return;

    socket.emit('discussion:send', {
      targetType,
      targetId,
      content: newContent.trim()
    }, (response) => {
      if (response && response.success) {
        setDiscussions((prev) => [...prev, response.discussion]);
        setNewContent('');
      } else if (response && response.error) {
        alert(response.error);
      }
    });
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col h-96">
      <h3 className="text-md font-bold text-slate-100 mb-3 flex items-center gap-2">
        <MessageSquare className="w-4 h-4 text-indigo-400" /> {targetType} Discussion
      </h3>

      <div className="flex-1 overflow-y-auto space-y-3 pr-2 mb-3">
        {loading ? (
          <div className="text-center text-slate-500 py-4 text-sm">Loading discussions...</div>
        ) : discussions.length === 0 ? (
          <div className="text-center text-slate-500 py-4 text-sm">No discussion messages yet. Start the conversation!</div>
        ) : (
          discussions.map((disc) => (
            <div key={disc._id} className="bg-slate-950 p-3 rounded-lg border border-slate-800/60 space-y-1">
              <div className="flex justify-between items-center text-xs">
                <span className="font-semibold text-indigo-400">{disc.sender?.name || 'User'}</span>
                <span className="text-slate-500">{new Date(disc.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
              </div>
              <p className="text-sm text-slate-200">{disc.content}</p>
            </div>
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      <form onSubmit={handleSend} className="flex gap-2">
        <input
          type="text"
          placeholder="Type discussion message..."
          value={newContent}
          onChange={(e) => setNewContent(e.target.value)}
          className="flex-1 bg-slate-950 text-slate-100 text-sm px-3 py-2 rounded-lg border border-slate-800 focus:outline-none focus:border-indigo-500"
        />
        <button
          type="submit"
          disabled={!newContent.trim()}
          className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white px-4 py-2 rounded-lg text-sm flex items-center justify-center transition-colors"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}
