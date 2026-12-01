import type { Student, UserProfile } from '@/constants/types';
import { resolveAvatarUrls } from '@/services/avatarService';
import { throwApiErrorIfPresent } from '@/services/apiError';
import { ratingService } from '@/services/ratingService';
import { getSupabaseClient } from '@/services/supabase';

type ProfileRow = {
  id: string;
  full_name: string;
  major: string;
  academic_year: string;
  avatar_url: string | null;
  availability: string;
  bio: string;
};

type SkillRow = {
  user_id: string;
  skill_type: 'teaches' | 'learns';
  skill_name: string;
};

const profileColors = ['#4F6EF7', '#958CE8', '#F4845F', '#34C98E', '#F0B64D'];

function getProfileColor(id: string): string {
  const hash = [...id].reduce((value, character) => value + character.charCodeAt(0), 0);
  return profileColors[hash % profileColors.length];
}

function getMatchScore(profile: UserProfile, teaches: string[], learns: string[]): number {
  const directions = [
    {
      available: profile.teaches.length > 0 && learns.length > 0,
      matches: profile.teaches.some((skill) => learns.includes(skill)),
    },
    {
      available: profile.learns.length > 0 && teaches.length > 0,
      matches: profile.learns.some((skill) => teaches.includes(skill)),
    },
  ].filter((direction) => direction.available);

  if (!directions.length) return 0;
  return Math.round(
    (directions.filter((direction) => direction.matches).length / directions.length) * 100
  );
}

export const discoveryService = {
  async listDiscoverableStudents(
    userId: string,
    ownProfile: UserProfile
  ): Promise<Student[]> {
    const client = getSupabaseClient();
    const profileResult = await client
      .from('profiles')
      .select('id,full_name,major,academic_year,avatar_url,availability,bio')
      .eq('is_discoverable', true)
      .neq('id', userId)
      .order('full_name', { ascending: true });
    throwApiErrorIfPresent(profileResult);
    const profileData = profileResult.data;

    const profiles: ProfileRow[] = profileData ?? [];
    if (!profiles.length) return [];

    const skillResult = await client
      .from('profile_skills')
      .select('user_id,skill_type,skill_name')
      .in('user_id', profiles.map((profile) => profile.id));
    throwApiErrorIfPresent(skillResult);
    const skillData = skillResult.data;
    const [ratingSummaries, avatarUrls] = await Promise.all([
      ratingService.getPublicSummaries(profiles.map((profile) => profile.id)),
      resolveAvatarUrls(profiles.map((profile) => profile.avatar_url)),
    ]);

    const skillsByUser = new Map<string, SkillRow[]>();
    for (const skill of (skillData ?? []) as SkillRow[]) {
      const userSkills = skillsByUser.get(skill.user_id) ?? [];
      userSkills.push(skill);
      skillsByUser.set(skill.user_id, userSkills);
    }

    return profiles.map((profile) => {
      const skills = skillsByUser.get(profile.id) ?? [];
      const teaches = skills
        .filter((skill) => skill.skill_type === 'teaches')
        .map((skill) => skill.skill_name);
      const learns = skills
        .filter((skill) => skill.skill_type === 'learns')
        .map((skill) => skill.skill_name);
      const rating = ratingSummaries[profile.id];
      return {
        id: profile.id,
        name: profile.full_name || 'SkillSwap member',
        major: profile.major || '',
        year: profile.academic_year || '',
        image: profile.avatar_url ? avatarUrls.get(profile.avatar_url) ?? '' : '',
        teaches,
        learns,
        match: getMatchScore(ownProfile, teaches, learns),
        rating: rating?.average === null || rating?.average === undefined
          ? undefined
          : rating.average.toFixed(1),
        ratingCount: rating?.count || undefined,
        bio: profile.bio || '',
        availability: profile.availability || '',
        color: getProfileColor(profile.id),
      };
    });
  },
};
