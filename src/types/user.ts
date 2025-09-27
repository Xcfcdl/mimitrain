export interface UserProfile {
  id: string;
  email: string;
  role: 'member' | 'super_admin';
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface UserStats {
  totalTrainingTime: number;
  completedMaterials: number;
  currentStreak: number;
  lastTrainedAt: string;
  totalMaterialsUploaded: number;
  storageUsed: number;
  storageLimit: number;
}

export interface AccountSettings {
  notifications: {
    emailNotifications: boolean;
    trainingReminders: boolean;
    progressUpdates: boolean;
  };
  preferences: {
    defaultDifficulty: 'beginner' | 'intermediate' | 'advanced';
    defaultPlaybackSpeed: number;
    autoPlayNext: boolean;
    showSubtitles: boolean;
  };
  privacy: {
    profileVisibility: 'public' | 'private';
    shareProgress: boolean;
    allowDataCollection: boolean;
  };
}