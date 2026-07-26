export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
  displayName?: string;
}

export interface AddOwnerRequest {
  email: string;
  password: string;
  displayName?: string;
}

export interface AuthResponse {
  token: string;
  tokenType: string;
  ownerId: number;
  email: string;
  displayName: string | null;
}

/** Full owner record from GET /api/owners. */
export interface Owner {
  id: number;
  email: string;
  displayName: string | null;
  createdAt: string;
}

/** Minimal authenticated-owner identity kept in the client. */
export interface AuthOwner {
  id: number;
  email: string;
  displayName: string | null;
}
