import { Task, Meeting, Goal } from '../types';

// Initialize LocalStorage with starter data if empty
const initializeStorage = () => {
  if (!localStorage.getItem('nebula_tasks')) {
     localStorage.setItem('nebula_tasks', JSON.stringify([
        { id: '1', title: 'Review Q3 Financials', status: 'In Progress', dueDate: new Date().toISOString(), priority: 'High' },
        { id: '2', title: 'Email Fred about Q4', status: 'Not Started', dueDate: new Date().toISOString(), priority: 'Medium' },
        { id: '3', title: 'Update Architecture Diagram', status: 'Done', dueDate: new Date().toISOString(), priority: 'Low' },
     ]));
  }
  if (!localStorage.getItem('nebula_meetings')) {
      // Create a meeting for tomorrow
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      tomorrow.setHours(14, 0, 0, 0);
      const endTomorrow = new Date(tomorrow);
      endTomorrow.setHours(15, 0, 0, 0);

      localStorage.setItem('nebula_meetings', JSON.stringify([
        {
            id: '1',
            title: 'Q4 Product Strategy',
            startTime: new Date(new Date().setHours(10, 0, 0, 0)).toISOString(),
            endTime: new Date(new Date().setHours(11, 0, 0, 0)).toISOString(),
            attendees: ['fred@company.com', 'sarah@company.com'],
            status: 'completed',
            summary: 'discussed the roadmap for Q4, focused on AI integration.',
            platform: 'google_meet'
        },
        {
            id: '2',
            title: 'Design Review: Nebula UI',
            startTime: tomorrow.toISOString(),
            endTime: endTomorrow.toISOString(),
            attendees: ['design-team@company.com'],
            status: 'upcoming',
            platform: 'zoom'
        }
      ]));
  }
  if (!localStorage.getItem('nebula_goals')) {
      localStorage.setItem('nebula_goals', JSON.stringify([
        { 
            id: '1', 
            title: 'Launch Nebula Beta', 
            progress: 75, 
            targetDate: '2023-12-01',
            risks: ['Timeline tight on mobile optimization', 'API rate limits'],
            suggestions: ['Prioritize core features', 'Implement caching layer']
        },
        { 
            id: '2', 
            title: 'Hire Senior Frontend Dev', 
            progress: 30, 
            targetDate: '2023-11-15',
            risks: ['Low applicant volume'],
            suggestions: ['Boost post on LinkedIn', 'Reach out to network']
        }
      ]));
  }
};

initializeStorage();

// Helpers
const getStoredData = (key: string) => JSON.parse(localStorage.getItem(key) || '[]');
const setStoredData = (key: string, data: any) => localStorage.setItem(key, JSON.stringify(data));
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

export const GoogleService = {
  fetchMeetings: async (connectedServices?: any): Promise<Meeting[]> => {
    await delay(600);
    // In a real app, if calendar is disconnected, we might return [] or cached data
    // For the Home page summary, we might want to show nothing if not connected.
    if (connectedServices && !connectedServices.calendar) {
        // We return empty array to simulate "no access"
        return []; 
    }
    return getStoredData('nebula_meetings');
  },

  fetchTasks: async (): Promise<Task[]> => {
    await delay(400);
    return getStoredData('nebula_tasks');
  },

  fetchGoals: async (): Promise<Goal[]> => {
    await delay(400);
    return getStoredData('nebula_goals');
  },

  fetchZoomTranscript: async (meetingId: string, connectedServices?: any): Promise<string> => {
     await delay(1000);
     
     // Check for manually uploaded transcripts first - PRIORITY
     const manualData = localStorage.getItem('nebula_zoom_manual_data');
     if (manualData) {
        return `[SYSTEM: Found Manually Uploaded Zoom Transcript. Use this for analysis.]\n\n${manualData}`;
     }

     if (connectedServices && !connectedServices.zoom) {
         return "Error: Zoom is not connected. Please connect it in Settings to access transcripts.";
     }
     
     // Simulating dynamic transcript retrieval
     // If ID matches the one in our mock data
     if (meetingId.includes('2') || meetingId.toLowerCase().includes('design')) {
         return "Transcript [Zoom - Design Review]:\nSarah: The glassmorphism looks great, but accessibility is a concern.\nMike: We can add a high-contrast toggle.\nSarah: Good idea. Let's also ensure the sidebar is collapsible.\nAction Item: Update contrast ratios.";
     }
     
     return "No transcript found for this meeting ID. (Mock: Try asking about the Design Review or upload a transcript in Settings)";
  },

  searchDrive: async (query: string, connectedServices?: any): Promise<string> => {
      await delay(1200);
      if (connectedServices && !connectedServices.drive) {
          return "Error: Google Drive is not connected. Please connect it in Settings.";
      }
      // Mock search results
      return `Found 3 documents in Google Drive for "${query}":\n1. "Q4_Financials_Draft.pdf" (Modified yesterday)\n2. "Project_Nebula_Specs.gdoc" (Owner: Me)\n3. "Meeting_Notes_2023.txt"`;
  },

  executeCommand: async (action: string, details: any, connectedServices?: any): Promise<string> => {
    console.log(`Executing External API Command: ${action}`, details);
    await delay(1000);

    if (action === 'email') {
        if (connectedServices && !connectedServices.gmail) {
            return "Failed: Gmail is not connected. Please connect in Settings.";
        }
        // In a real app, this sends an email. Here we just acknowledge.
        return `Drafted email to ${details.recipient} with subject "${details.subject}". Saved to Drafts folder in Gmail.`;
    }

    if (action === 'calendar_event') {
        if (connectedServices && !connectedServices.calendar) {
            return "Failed: Google Calendar is not connected. Please connect in Settings.";
        }
        
        // Actually save to local mock DB so it appears in the UI
        const meetings = getStoredData('nebula_meetings');
        const newMeeting: Meeting = {
            id: Date.now().toString(),
            title: details.title,
            startTime: new Date().toISOString(), // Simplified time logic for mock
            endTime: new Date(new Date().getTime() + 3600000).toISOString(),
            attendees: details.attendees ? details.attendees.split(',') : ['me'],
            status: 'upcoming',
            platform: 'google_meet',
            summary: 'Scheduled via Nebula AI'
        };
        meetings.push(newMeeting);
        setStoredData('nebula_meetings', meetings);

        return `Scheduled "${details.title}". It has been added to your Agenda.`;
    }

    return "Command executed successfully.";
  }
};