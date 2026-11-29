import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { Bot, Send, User, Sparkles, RefreshCcw, AlertCircle, MessageSquare, Info } from 'lucide-react';

const DEMO_FAQ = {
  'how do i create a product?': 'To create a product, navigate to the Inventory module, click on "Add Product", fill in the required details like product name, SKU, and price, and then click "Save".',
  'how do i apply for leave?': 'Go to the Leave Management module, click on "Apply Leave", select the leave type, start and end dates, provide a reason, and submit the request.',
  'what is the workflow for sales orders?': 'Sales orders follow a workflow: Create Quotation -> Convert to Sales Order -> Process Shipment -> Generate Invoice -> Receive Payment.',
  'how do i check my attendance?': 'Navigate to the Attendance module and click on "My Attendance" to view your daily check-in and check-out times.'
};

const SUGGESTED_QUESTIONS = Object.keys(DEMO_FAQ);

const AIAssistantPage = () => {
  const [messages, setMessages] = useState([
    { role: 'assistant', content: 'Hello! I am your AI ERP Assistant. How can I help you with your business metrics or ERP operations today?' }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async (messageText = input) => {
    if (!messageText.trim()) return;

    const userMessage = { role: 'user', content: messageText };
    setMessages((prev) => [...prev, userMessage]);
    if (messageText === input) setInput('');
    setLoading(true);
    setError(null);

    try {
      const response = await axios.post('/api/ai/chat', { message: messageText });
      setMessages((prev) => [...prev, { role: 'assistant', content: response.data.response }]);
    } catch (err) {
      console.error('AI API Error:', err);
      // Fallback to Demo Mode
      const lowerMsg = messageText.toLowerCase();
      const demoResponse = DEMO_FAQ[lowerMsg] || "I'm currently in demo mode. Please ask about product creation, leave applications, sales order workflows, or attendance.";
      setMessages((prev) => [...prev, { role: 'assistant', content: demoResponse }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0B1120] text-[#E2E8F0] p-6 flex flex-col">
      <div className="flex items-center gap-3 mb-6 bg-[#1E293B] p-4 rounded-2xl border border-[#334155]">
        <Bot className="text-[#38BDF8]" size={32} />
        <div>
          <h1 className="text-2xl font-bold text-white">AI ERP Assistant</h1>
          <p className="text-sm text-[#94A3B8]">Get insights and guidance on your ERP operations.</p>
        </div>
      </div>


      <div className="flex-1 bg-[#1E293B] border border-[#334155] rounded-2xl p-6 overflow-y-auto mb-6 space-y-4">
        {messages.map((msg, idx) => (
          <div key={idx} className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : ''}`}>
            {msg.role === 'assistant' && <div className="w-8 h-8 rounded-full bg-[#0F172A] flex items-center justify-center border border-[#334155]"><Bot size={18} className="text-[#38BDF8]" /></div>}
            <div className={`max-w-[70%] p-4 rounded-2xl ${msg.role === 'user' ? 'bg-[#2563EB] text-white' : 'bg-[#0F172A] text-[#E2E8F0] border border-[#334155]'}`}>
              {msg.content}
            </div>
            {msg.role === 'user' && <div className="w-8 h-8 rounded-full bg-[#2563EB] flex items-center justify-center"><User size={18} className="text-white" /></div>}
          </div>
        ))}
        {loading && (
          <div className="flex gap-3">
            <div className="w-8 h-8 rounded-full bg-[#0F172A] flex items-center justify-center border border-[#334155]"><Bot size={18} className="text-[#38BDF8]" /></div>
            <div className="p-4 rounded-2xl bg-[#0F172A] border border-[#334155] text-[#94A3B8] flex items-center gap-2">
              <RefreshCcw className="animate-spin" size={16} /> Thinking...
            </div>
          </div>
        )}
        {error && (
          <div className="p-4 rounded-2xl bg-red-900/20 border border-red-500/50 text-red-400 flex items-center gap-2">
            <AlertCircle size={16} /> {error}
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="flex flex-wrap gap-2 mb-4">
        {SUGGESTED_QUESTIONS.map((q, i) => (
          <button
            key={i}
            onClick={() => handleSend(q)}
            className="text-xs bg-[#0F172A] hover:bg-[#1E293B] border border-[#334155] text-[#94A3B8] px-3 py-1.5 rounded-full transition"
          >
            {q}
          </button>
        ))}
      </div>
      <div className="flex gap-3">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyPress={(e) => e.key === 'Enter' && handleSend()}
          placeholder="Ask about sales, inventory, or ERP usage..."
          className="flex-1 bg-[#1E293B] border border-[#334155] text-white px-4 py-3 rounded-xl focus:outline-none focus:border-[#2563EB]"
        />
        <button
          onClick={() => handleSend()}
          disabled={loading}
          className="px-6 py-3 bg-[#2563EB] hover:bg-blue-600 text-white rounded-xl font-semibold transition flex items-center gap-2"
        >
          <Send size={18} /> Send
        </button>
      </div>
    </div>
  );
};

export default AIAssistantPage;
