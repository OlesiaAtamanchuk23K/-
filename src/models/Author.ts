import { BaseModel } from './BaseModel';

export class Author extends BaseModel {
  name: string;
  biography?: string;
  birthYear?: number;
  nationality?: string;

  constructor(data: Partial<Author>) {
    super(data);
    this.name = data.name || '';
    this.biography = data.biography;
    this.birthYear = data.birthYear;
    this.nationality = data.nationality;
  }

  toString(): string {
    return `${this.name} (${this.birthYear || '?'}${this.nationality ? `, ${this.nationality}` : ''})`;
  }
}