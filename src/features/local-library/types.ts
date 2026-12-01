export interface LocalTrack {
  id: string;
  file: File;
  objectUrl: string;
  title: string;
  artist: string;
  album: string | null;
  duration: number | null;
  artwork: string | null;
  metadataStatus: 'available' | 'missing' | 'unreadable';
  addedAt: number;
}

export interface LocalPlaylist {
  id: string;
  name: string;
  trackIds: string[];
  createdAt: number;
  updatedAt: number;
}
