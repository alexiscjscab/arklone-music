export interface SpotifyImage {
  url: string;
  height: number | null;
  width: number | null;
}

export interface SpotifyArtist {
  id: string;
  name: string;
  uri: string;
  images?: SpotifyImage[];
  genres?: string[];
}

export interface SpotifyAlbum {
  id: string;
  name: string;
  uri: string;
  images: SpotifyImage[];
  artists: Pick<SpotifyArtist, 'id' | 'name' | 'uri'>[];
  release_date?: string;
  total_tracks?: number;
}

export interface SpotifyTrack {
  id: string | null;
  name: string;
  uri: string;
  type?: string;
  duration_ms: number;
  artists: Pick<SpotifyArtist, 'id' | 'name' | 'uri'>[];
  album: SpotifyAlbum;
  is_playable?: boolean;
}

export interface SpotifyAlbumTrack {
  id: string | null;
  name: string;
  uri: string;
  duration_ms: number;
  artists: Pick<SpotifyArtist, 'id' | 'name' | 'uri'>[];
  is_playable?: boolean;
}

export interface SpotifyPlaylistItem {
  item: SpotifyTrack | null;
}

export interface SpotifyPlaylist {
  id: string;
  name: string;
  uri: string;
  description: string | null;
  images: SpotifyImage[];
  external_urls: { spotify: string };
  public?: boolean | null;
  tracks?: { total?: number } | null;
}

export type SpotifyLibraryItem = SpotifyTrack | SpotifyAlbum | SpotifyArtist | SpotifyPlaylist;

export interface SpotifyProfile {
  id: string;
  display_name: string | null;
  images: SpotifyImage[];
  external_urls: { spotify: string };
}

export interface SpotifyPage<T> {
  items: T[];
  next: string | null;
  total: number;
  limit?: number;
  offset?: number;
}

export interface SpotifySearchResults {
  tracks: SpotifyPage<SpotifyTrack>;
  albums: SpotifyPage<SpotifyAlbum>;
  artists: SpotifyPage<SpotifyArtist>;
  playlists: SpotifyPage<SpotifyPlaylist>;
}

export interface SpotifySavedAlbum {
  added_at: string;
  album: SpotifyAlbum;
}

export interface SpotifySavedTrack {
  added_at: string;
  track: SpotifyTrack | null;
}

export interface SpotifyFollowingArtists {
  artists: SpotifyPage<SpotifyArtist> & {
    cursors: { after: string | null; before: string | null };
  };
}

export interface SpotifyPlaybackTrack {
  id: string | null;
  name: string;
  uri: string;
  artists: Pick<SpotifyArtist, 'name'>[];
  album: { images: SpotifyImage[] };
}

export interface SpotifyPlaybackState {
  paused: boolean;
  position: number;
  duration: number;
  track_window: {
    current_track: SpotifyPlaybackTrack | null;
    previous_tracks?: SpotifyPlaybackTrack[];
    next_tracks?: SpotifyPlaybackTrack[];
  };
}
