export interface AuthUserSummary {
  id: string;
  email: string;
  fullName: string;
  role: string;
  designation: string | null;
  organization: string | null;
  profilePhoto: string | null;
}

export interface AuthTokenResponse {
  accessToken: string;
  refreshToken: string;
  user: AuthUserSummary;
}
