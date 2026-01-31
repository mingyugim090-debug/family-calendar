export interface Family {
  id: string;
  name: string;
  invite_code: string;
  cover_image_url: string | null;
  created_at: string;
}

export interface Profile {
  id: string;
  family_id: string | null;
  display_name: string;
  avatar_url: string | null;
  color: string;
  role: 'admin' | 'member';
  kakao_id: string | null;
  notify_enabled: boolean;
  created_at: string;
  updated_at: string;
}

export type FamilyMember = Profile & {
  family?: Family;
};
