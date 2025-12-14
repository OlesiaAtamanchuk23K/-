import { BaseModel } from './BaseModel';
import { MediaItem } from './MediaItem';
import { User } from './User';

export class UserCollection extends BaseModel {
  userId: string;
  mediaId: string;
  media?: MediaItem;
  user?: User;

  constructor(data: Partial<UserCollection>) {
    super(data);
    this.userId = data.userId || '';
    this.mediaId = data.mediaId || '';
    this.media = data.media;
    this.user = data.user;
  }

  toString(): string {
    return `Коллекция: ${this.media?.title || this.mediaId}`;
  }
}