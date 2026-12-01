import type { UserProfile } from '@/constants/types';
import { resolveAvatarUrls } from '@/services/avatarService';
import { throwApiErrorIfPresent } from '@/services/apiError';
import { getSupabaseClient } from '@/services/supabase';

const emptyProfile: UserProfile = {
  name: '', major: '', year: '', image: '', availability: '', bio: '', teaches: [], learns: [],
};

export const profileService = {
  async getMyProfile(): Promise<UserProfile> {
    const client = getSupabaseClient();
    const { data: authData, error: authError } = await client.auth.getUser();
    if (authError || !authData.user) throw authError ?? new Error('Session expired');
    const [profileResult, skillsResult] = await Promise.all([
      client.from('profiles').select('full_name,major,academic_year,avatar_url,availability,bio').eq('id', authData.user.id).single(),
      client.from('profile_skills').select('skill_type,skill_name').eq('user_id', authData.user.id),
    ]);
    throwApiErrorIfPresent(profileResult);
    throwApiErrorIfPresent(skillsResult);
    const { data } = profileResult;
    const { data: skills } = skillsResult;
    if (!data) throw new Error('Profile record is missing for the signed-in user');
    const avatarUrls = await resolveAvatarUrls([data.avatar_url]);
    return {
      name: data.full_name ?? '', major: data.major ?? '', year: data.academic_year ?? '',
      image: data.avatar_url ? avatarUrls.get(data.avatar_url) ?? '' : '',
      avatarPath: data.avatar_url && !/^https?:\/\//i.test(data.avatar_url)
        ? data.avatar_url
        : undefined,
      availability: data.availability ?? '', bio: data.bio ?? '',
      teaches: (skills ?? []).filter((skill) => skill.skill_type === 'teaches').map((skill) => skill.skill_name),
      learns: (skills ?? []).filter((skill) => skill.skill_type === 'learns').map((skill) => skill.skill_name),
    };
  },

  async saveMyProfile(profile: UserProfile): Promise<void> {
    const client = getSupabaseClient();
    const { data: authData, error: authError } = await client.auth.getUser();
    if (authError || !authData.user) throw authError ?? new Error('Session expired');
    const userId = authData.user.id;
    const profileResult = await client.from('profiles').update({
      full_name: profile.name.trim(), major: profile.major.trim(),
      academic_year: profile.year.trim(), avatar_url: profile.avatarPath || profile.image || null,
      availability: profile.availability.trim(), bio: profile.bio.trim(),
    }).eq('id', userId).select('id').maybeSingle();
    throwApiErrorIfPresent(profileResult);
    const updatedProfile = profileResult.data;
    if (!updatedProfile) throw new Error('Profile record is missing for the signed-in user');

    const deleteResult = await client.from('profile_skills').delete().eq('user_id', userId);
    throwApiErrorIfPresent(deleteResult);
    const rows = [
      ...profile.teaches.map((skill_name) => ({ user_id: userId, skill_type: 'teaches', skill_name })),
      ...profile.learns.map((skill_name) => ({ user_id: userId, skill_type: 'learns', skill_name })),
    ];
    if (rows.length) {
      const insertResult = await client.from('profile_skills').insert(rows);
      throwApiErrorIfPresent(insertResult);
    }
  },
};

export { emptyProfile };
