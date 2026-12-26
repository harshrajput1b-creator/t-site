export type Video = {
  id: string;
  youtubeId: string;
  title: string;
  description: string;
  date: string; // YYYY-MM-DD
  category: string;
  featured: boolean;
};

export type Note = { id: string; title: string; kind: string; date: string; body: string };

export type Contact = { email: string; youtube: string; linkedin: string; x: string; github: string };

export type Enquiry = { id: string; name: string; email: string; message: string; at: string };

export type Content = { videos: Video[]; notes: Note[]; contact: Contact };

export type FormState = { error?: string; message?: string };
