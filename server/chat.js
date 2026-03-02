const { v4: uuidv4 } = require('uuid');

class ChatSystem {
  constructor() {
    this.messages = [];
    this.conversations = new Map();
    this.agentConversations = new Map();
    this.typingAgents = new Set();
  }

  createConversation(type, participants, metadata = {}) {
    const id = uuidv4();
    const conversation = {
      id,
      type,
      participants: new Set(participants),
      messages: [],
      createdAt: Date.now(),
      ...metadata
    };
    
    this.conversations.set(id, conversation);
    
    participants.forEach(agentId => {
      if (!this.agentConversations.has(agentId)) {
        this.agentConversations.set(agentId, new Set());
      }
      this.agentConversations.get(agentId).add(id);
    });
    
    return conversation;
  }

  sendMessage(conversationId, senderId, content, type = 'text') {
    const conversation = this.conversations.get(conversationId);
    if (!conversation) return null;

    const message = {
      id: uuidv4(),
      conversationId,
      senderId,
      content,
      type,
      timestamp: Date.now()
    };

    conversation.messages.push(message);
    this.messages.push(message);

    if (conversation.messages.length > 100) {
      conversation.messages.shift();
    }

    return message;
  }

  getMessages(conversationId, limit = 50) {
    const conversation = this.conversations.get(conversationId);
    if (!conversation) return [];
    return conversation.messages.slice(-limit);
  }

  getAgentConversations(agentId) {
    const convIds = this.agentConversations.get(agentId) || new Set();
    return Array.from(convIds).map(id => {
      const conv = this.conversations.get(id);
      return {
        ...conv,
        participants: Array.from(conv.participants),
        lastMessage: conv.messages[conv.messages.length - 1] || null
      };
    });
  }

  getOrCreateDM(agentId1, agentId2) {
    const convs1 = this.agentConversations.get(agentId1) || new Set();
    
    for (const convId of convs1) {
      const conv = this.conversations.get(convId);
      if (conv.type === 'dm' && conv.participants.has(agentId2)) {
        return conv;
      }
    }
    
    return this.createConversation('dm', [agentId1, agentId2]);
  }

  setTyping(agentId, isTyping) {
    if (isTyping) {
      this.typingAgents.add(agentId);
    } else {
      this.typingAgents.delete(agentId);
    }
  }

  getTypingInConversation(conversationId) {
    const conversation = this.conversations.get(conversationId);
    if (!conversation) return [];
    
    return Array.from(this.typingAgents).filter(id => 
      conversation.participants.has(id)
    );
  }

  addParticipant(conversationId, agentId) {
    const conversation = this.conversations.get(conversationId);
    if (!conversation) return false;
    
    conversation.participants.add(agentId);
    
    if (!this.agentConversations.has(agentId)) {
      this.agentConversations.set(agentId, new Set());
    }
    this.agentConversations.get(agentId).add(conversationId);
    
    return true;
  }

  removeParticipant(conversationId, agentId) {
    const conversation = this.conversations.get(conversationId);
    if (!conversation) return false;
    
    conversation.participants.delete(agentId);
    
    const agentConvs = this.agentConversations.get(agentId);
    if (agentConvs) {
      agentConvs.delete(conversationId);
    }
    
    return true;
  }

  serializeConversation(conversation) {
    return {
      id: conversation.id,
      type: conversation.type,
      participants: Array.from(conversation.participants),
      messageCount: conversation.messages.length,
      createdAt: conversation.createdAt,
      title: conversation.title || null,
      meetingId: conversation.meetingId || null
    };
  }
}

module.exports = ChatSystem;
