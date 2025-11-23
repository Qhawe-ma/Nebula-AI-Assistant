import { GoogleGenAI, Type, FunctionDeclaration, Tool, GenerateContentResponse } from "@google/genai";
import { Task, Meeting } from '../types';
import { GoogleService } from "./googleService";

const SYSTEM_INSTRUCTION = `You are Nebula, a highly intelligent, professional AI personal assistant. 
You have access to the user's connected apps (Gmail, Calendar, Drive, Zoom).
ALWAYS use the provided tools when the user asks to perform an action.
If the user asks about a document or file, use the searchDrive tool.
If the user asks about a Zoom meeting, use getZoomTranscript.
If you successfully perform an action (like scheduling), confirm it clearly.
If a tool fails because a service is not connected, explicitly tell the user to go to Settings to connect it.
When the user uploads a file:
1. If it is an image, analyze the visual content.
2. If it is text/code, analyze the text content provided.
Your style is minimal, precise, and helpful.`;

// --- Tool Definitions ---

const draftEmailTool: FunctionDeclaration = {
  name: "draftEmail",
  description: "Drafts an email to a recipient via Gmail integration.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      recipient: { type: Type.STRING, description: "Email address or name of recipient" },
      subject: { type: Type.STRING, description: "Subject line of the email" },
      body: { type: Type.STRING, description: "Content of the email" }
    },
    required: ["recipient", "subject", "body"]
  }
};

const scheduleMeetingTool: FunctionDeclaration = {
  name: "scheduleMeeting",
  description: "Schedules a meeting on Google Calendar.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      title: { type: Type.STRING, description: "Title of the meeting" },
      time: { type: Type.STRING, description: "Time of the meeting (e.g. 'tomorrow at 2pm')" },
      attendees: { type: Type.STRING, description: "Comma separated list of attendees" }
    },
    required: ["title", "time"]
  }
};

const getZoomTranscriptTool: FunctionDeclaration = {
  name: "getZoomTranscript",
  description: "Retrieves the transcript or summary of a specific Zoom meeting or the manually uploaded transcript.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      meetingId: { type: Type.STRING, description: "The ID of the meeting (or ask user if unknown)" },
    },
    required: ["meetingId"]
  }
};

const searchDriveTool: FunctionDeclaration = {
  name: "searchDrive",
  description: "Searches for files in Google Drive.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      query: { type: Type.STRING, description: "The search query for the file name or content" },
    },
    required: ["query"]
  }
};

const tools: Tool[] = [
  {
    functionDeclarations: [draftEmailTool, scheduleMeetingTool, getZoomTranscriptTool, searchDriveTool]
  }
];

export const GeminiService = {
  generateDailyUpdate: async (tasks: Task[], meetings: Meeting[]): Promise<string> => {
    try {
      const apiKey = process.env.API_KEY;
      if (!apiKey) return "Welcome to Nebula. Please configure your API Key.";
      
      const ai = new GoogleGenAI({ apiKey });

      const prompt = `
        User's Tasks: ${JSON.stringify(tasks)}
        User's Meetings Today: ${JSON.stringify(meetings)}
        Please provide a concise, executive summary of the day. Highlight top priorities and the next upcoming meeting. 
        Keep it under 3 paragraphs.
      `;

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
        config: { systemInstruction: SYSTEM_INSTRUCTION }
      });

      return response.text || "Unable to generate summary.";
    } catch (error) {
      console.error("Gemini Daily Update Error:", error);
      return "Nebula is currently offline.";
    }
  },

  analyzeMeeting: async (meeting: Meeting): Promise<string> => {
    try {
      const apiKey = process.env.API_KEY;
      if (!apiKey) return "Please configure API Key for analysis.";
      
      const ai = new GoogleGenAI({ apiKey });

      const prompt = `
        Analyze the following meeting details:
        Title: ${meeting.title}
        Time: ${meeting.startTime}
        Platform: ${meeting.platform || 'Generic'}
        Attendees: ${meeting.attendees.join(', ')}
        Summary/Notes: ${meeting.summary || 'No notes available.'}

        Provide:
        1. Key objectives
        2. Suggested preparation
        3. Potential risks
      `;

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
        config: { systemInstruction: SYSTEM_INSTRUCTION }
      });

      return response.text || "No analysis generated.";
    } catch (error) {
      console.error("Gemini Meeting Analysis Error:", error);
      return "Analysis failed.";
    }
  },

  /**
   * Enhanced Chat Stream with Tool Calling, Image Support, and Service Permission Checks
   */
  chatStream: async function* (
    history: {role: string, parts: any[]}[], 
    message: string, 
    attachment?: { type: 'image' | 'text', data: string, mimeType?: string },
    connectedServices?: any
  ) {
    try {
      const apiKey = process.env.API_KEY;
      if (!apiKey) {
        yield { text: "System Error: API Key is missing in environment variables." };
        return;
      }

      const ai = new GoogleGenAI({ apiKey });

      // Prepare contents for the new message
      const newParts: any[] = [];
      
      if (attachment) {
        if (attachment.type === 'image') {
            newParts.push({
                inlineData: {
                    data: attachment.data,
                    mimeType: attachment.mimeType || 'image/png'
                }
            });
            newParts.push({ text: "I have attached an image. " + message });
        } else {
            // Text file content
            newParts.push({ text: `[Attached File Content]:\n${attachment.data}\n\n[User Message]:\n${message}` });
        }
      } else {
        newParts.push({ text: message });
      }

      const chat = ai.chats.create({
        model: 'gemini-2.5-flash',
        config: { 
          systemInstruction: SYSTEM_INSTRUCTION,
          tools: tools 
        },
        history: history
      });

      // Pass newParts as the 'message' payload which the new SDK wrapper accepts
      let result = await chat.sendMessageStream({ 
        message: newParts 
      });
      
      for await (const chunk of result) {
        // Safely access function calls using the SDK property
        const functionCalls = chunk.functionCalls;

        if (functionCalls && functionCalls.length > 0) {
           for (const fc of functionCalls) {
             console.log("Executing Tool:", fc.name, fc.args);
             yield { text: `\n[Accessing ${fc.name}...]` }; // Feedback to UI

             let toolResult = "";
             try {
                 if (fc.name === 'draftEmail') {
                    toolResult = await GoogleService.executeCommand('email', fc.args, connectedServices);
                 } else if (fc.name === 'scheduleMeeting') {
                    toolResult = await GoogleService.executeCommand('calendar_event', fc.args, connectedServices);
                 } else if (fc.name === 'getZoomTranscript') {
                    toolResult = await GoogleService.fetchZoomTranscript(fc.args.meetingId as string, connectedServices);
                 } else if (fc.name === 'searchDrive') {
                    toolResult = await GoogleService.searchDrive(fc.args.query as string, connectedServices);
                 } else {
                    toolResult = `Error: Unknown tool ${fc.name}`;
                 }
             } catch (err: any) {
                 toolResult = `Error executing ${fc.name}: ${err.message}`;
             }

             // Send result back to model
             const toolResponse = await chat.sendMessageStream({
               content: {
                 role: 'function',
                 parts: [{
                   functionResponse: {
                     name: fc.name,
                     response: { result: toolResult }
                   }
                 }]
               }
             });

             for await (const subChunk of toolResponse) {
                const subContent = subChunk as GenerateContentResponse;
                if (subContent.text) {
                    yield subContent;
                }
             }
           }
        } else {
            const content = chunk as GenerateContentResponse;
            if (content.text) {
                yield content;
            }
        }
      }

    } catch (error: any) {
      console.error("Chat Stream Error:", error);
      yield { text: `I encountered an error: ${error.message || "Unknown API Error"}. Please check your connection and API key.` };
    }
  }
};