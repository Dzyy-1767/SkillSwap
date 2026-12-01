import type { UserProfile } from '@/constants/types';
import { getSupabaseClient } from '@/services/supabase';

const emptyProfile: UserProfile = {
  name: '', major: '', year: '', image: '', availability: '', bio: '', teaches: [], learns: [],
};

export const profileService = {
  async getMyProfile(): Promise<UserProfile> {
    const client = getSupabaseClient();
    const { data: authData, error: authError } = await client.auth.getUser();
    if (authError || !authData.user) throw authError ?? new Error('Session expired');
    const [{ data, error }, { data: skills, error: skillsError }] = await Promise.all([
      client.from('profiles').select('full_name,major,academic_year,avatar_url,availability,bio').eq('id', authData.user.id).single(),
      client.from('profile_skills').select('skill_type,skill_name').eq('user_id', authData.user.id),
    ]);
    if (error) throw error;
    if (skillsError) throw skillsError;
    return {
      name: data.full_name ?? '', major: data.major ?? '', year: data.academic_year ?? '',
      image: data.avatar_url ?? '', availability: data.availability ?? '', bio: data.bio ?? '',
      teaches: (skills ?? []).filter((skill) => skill.skill_type === 'teaches').map((skill) => skill.skill_name),
      learns: (skills ?? []).filter((skill) => skill.skill_type === 'learns').map((skill) => skill.skill_name),
    };
  },

  async saveMyProfile(profile: UserProfile): Promise<void> {
    const client = getSupabaseClient();
    const { data: authData, error: authError } = await client.auth.getUser();
    if (authError || !authData.user) throw authError ?? new Error('Session expired');
    const userId = authData.user.id;
    const { data: updatedProfile, error } = await client.from('profiles').update({
      full_name: profile.name.trim(), major: profile.major.trim(),
      academic_year: profile.year.trim(), avatar_url: profile.image || null,
      availability: profile.availability.trim(), bio: profile.bio.trim(),
    }).eq('id', userId).select('id').maybeSingle();
    if (error) throw error;
    if (!updatedProfile) throw new Error('Profile record is missing for the signed-in user');

    const { error: deleteError } = await client.from('profile_skills').delete().eq('user_id', userId);
    if (deleteError) throw deleteError;
    const rows = [
      ...profile.teaches.map((skill_name) => ({ user_id: userId, skill_type: 'teaches', skill_name })),
      ...profile.learns.map((skill_name) => ({ user_id: userId, skill_type: 'learns', skill_name })),
    ];
    if (rows.length) {
      const { error: insertError } = await client.from('profile_skills').insert(rows);
      if (insertError) throw insertError;
    }
  },
};

export { emptyProfile };
