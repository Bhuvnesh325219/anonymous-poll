export type RoomStatus = 'OPEN' | 'CLOSED';

export interface ChatRoom {
  id: number;
  ownerId: number;
  name: string;
  status: RoomStatus;
  shareSlug: string | null;
  createdAt: string;
}

export interface CreateRoomRequest {
  name: string;
}

export interface RoomPublicView {
  slug: string;
  name: string;
  status: RoomStatus;
}
