export type Contact = {
  id: number;
  firstName: string;
  email: string;
  profilePictureUrl: string | null;
};

export type Profile = {
  username: string;
  firstName: string;
  lastName: string;
  email: string;
  profilePictureUrl: string | null;
};

export type Conversation = {
  id: number;
  contactFirstName: string;
  contactEmail?: string;
  contactProfilePictureUrl: string | null;
  contactOnline: boolean;
  lastMessageContent: string | null;
  lastMessageCreatedAt: string | null;
  lastMessageReadAt: string | null;
  lastMessageFromContact: boolean;
  unreadCount: number;
};

export type ChatMessage = {
  id: number;
  content: string;
  createdAt: string;
  senderId: number;
  senderEmail: string;
  senderFirstName: string;
  senderProfilePictureUrl: string | null;
  readAt: string | null;
};
