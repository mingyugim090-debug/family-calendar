import type { Profile } from './user';

export interface Photo {
  id: string;
  family_id: string;
  uploaded_by: string;
  image_url: string;
  thumbnail_url: string | null;
  caption: string | null;
  taken_at: string | null;
  created_at: string;
}

export type PhotoWithUploader = Photo & {
  uploader?: Profile;
};
