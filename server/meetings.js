const { v4: uuidv4 } = require('uuid');

class MeetingSystem {
  constructor(agentManager, chatSystem) {
    this.agentManager = agentManager;
    this.chatSystem = chatSystem;
    this.meetings = new Map();
    this.activeMeetings = new Set();
    this.meetingRoom = { x: 10, y: 5 }; // Center of office
  }

  // Start a new meeting
  startMeeting(title, agenda, participantIds, durationMinutes = 30) {
    const id = uuidv4();
    
    const meeting = {
      id,
      title,
      agenda,
      participantIds: new Set(participantIds),
      status: 'gathering', // gathering, active, ended
      startedAt: Date.now(),
      scheduledEnd: Date.now() + (durationMinutes * 60 * 1000),
      durationMinutes,
      decisions: [],
      conversationId: null,
      positions: new Map() // Store original positions
    };

    // Create conversation for meeting
    const conversation = this.chatSystem.createConversation('meeting', participantIds, {
      title,
      meetingId: id
    });
    meeting.conversationId = conversation.id;

    this.meetings.set(id, meeting);
    this.activeMeetings.add(id);

    // Move agents to meeting room
    participantIds.forEach(agentId => {
      const agent = this.agentManager.getAgent(agentId);
      if (agent) {
        // Save original position
        meeting.positions.set(agentId, { x: agent.x, y: agent.y });
        
        // Calculate position in meeting circle
        const index = participantIds.indexOf(agentId);
        const angle = (index / participantIds.length) * Math.PI * 2;
        const radius = 2;
        const targetX = this.meetingRoom.x + Math.cos(angle) * radius;
        const targetY = this.meetingRoom.y + Math.sin(angle) * radius;
        
        this.agentManager.moveAgent(agentId, targetX, targetY);
        this.agentManager.updateAgentStatus(agentId, 'walking');
      }
    });

    // Check if all arrived after delay
    setTimeout(() => this.checkAllArrived(id), 2000);

    return meeting;
  }

  // Check if all participants have arrived
  checkAllArrived(meetingId) {
    const meeting = this.meetings.get(meetingId);
    if (!meeting || meeting.status !== 'gathering') return;

    meeting.status = 'active';
    
    // Update all participants to talking state
    meeting.participantIds.forEach(agentId => {
      this.agentManager.updateAgentStatus(agentId, 'talking');
    });

    // Send system message
    this.chatSystem.sendMessage(
      meeting.conversationId,
      'system',
      `📢 Meeting "${meeting.title}" has started!\nAgenda: ${meeting.agenda}`,
      'system'
    );

    // Schedule auto-end
    setTimeout(() => {
      if (this.activeMeetings.has(meetingId)) {
        this.endMeeting(meetingId);
      }
    }, meeting.durationMinutes * 60 * 1000);
  }

  // Add message to meeting
  addMessage(meetingId, agentId, content) {
    const meeting = this.meetings.get(meetingId);
    if (!meeting || meeting.status !== 'active') return null;

    const message = this.chatSystem.sendMessage(
      meeting.conversationId,
      agentId,
      content,
      'text'
    );

    // Show chat bubble above agent
    const agent = this.agentManager.getAgent(agentId);
    if (agent) {
      agent.showChatBubble = true;
      agent.chatBubbleText = content.substring(0, 50);
      setTimeout(() => {
        agent.showChatBubble = false;
        agent.chatBubbleText = '';
      }, 5000);
    }

    return message;
  }

  // Add decision
  addDecision(meetingId, decision) {
    const meeting = this.meetings.get(meetingId);
    if (!meeting) return false;

    meeting.decisions.push({
      text: decision,
      timestamp: Date.now()
    });

    this.chatSystem.sendMessage(
      meeting.conversationId,
      'system',
      `✅ Decision recorded: ${decision}`,
      'system'
    );

    return true;
  }

  // End meeting
  endMeeting(meetingId) {
    const meeting = this.meetings.get(meetingId);
    if (!meeting) return null;

    meeting.status = 'ended';
    meeting.endedAt = Date.now();
    this.activeMeetings.delete(meetingId);

    // Send summary
    this.chatSystem.sendMessage(
      meeting.conversationId,
      'system',
      `🏁 Meeting "${meeting.title}" ended.\nDecisions made: ${meeting.decisions.length}`,
      'system'
    );

    // Return agents to their original positions
    meeting.participantIds.forEach(agentId => {
      const originalPos = meeting.positions.get(agentId);
      if (originalPos) {
        this.agentManager.moveAgent(agentId, originalPos.x, originalPos.y);
        this.agentManager.updateAgentStatus(agentId, 'walking');
        
        // Set back to idle after arrival
        setTimeout(() => {
          this.agentManager.updateAgentStatus(agentId, 'idle');
        }, 2000);
      }
    });

    return meeting;
  }

  // Get meeting info
  getMeeting(meetingId) {
    const meeting = this.meetings.get(meetingId);
    if (!meeting) return null;

    return {
      ...meeting,
      participantIds: Array.from(meeting.participantIds),
      messages: this.chatSystem.getMessages(meeting.conversationId)
    };
  }

  // Get active meetings
  getActiveMeetings() {
    return Array.from(this.activeMeetings).map(id => this.getMeeting(id));
  }

  // Get meeting stats
  getStats() {
    return {
      total: this.meetings.size,
      active: this.activeMeetings.size,
      completed: this.meetings.size - this.activeMeetings.size
    };
  }

  // Serialize for client
  serialize() {
    return Array.from(this.meetings.values()).map(m => ({
      id: m.id,
      title: m.title,
      agenda: m.agenda,
      status: m.status,
      participantCount: m.participantIds.size,
      durationMinutes: m.durationMinutes,
      startedAt: m.startedAt,
      decisions: m.decisions
    }));
  }
}

module.exports = MeetingSystem;
