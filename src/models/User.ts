import { BaseModel } from './BaseModel';

export class User extends BaseModel {
  username: string;
  email: string;
  password: string;
  name?: string;

  constructor(data: Partial<User>) {
    super(data);
    this.username = data.username || '';
    this.email = data.email || '';
    this.password = data.password || '';
    this.name = data.name;
  }

  toString(): string {
    return `${this.name || this.username} (${this.email})`;
  }

  toSafeObject(): any {
    return {
      id: this.id,
      username: this.username,
      email: this.email,
      name: this.name,
      createdAt: this.createdAt
    };
  }
}