import { BaseModel } from './BaseModel';

export class Genre extends BaseModel {
  name: string;
  description?: string;

  constructor(data: Partial<Genre>) {
    super(data);
    this.name = data.name || '';
    this.description = data.description;
  }

  toString(): string {
    return this.name;
  }
}